import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Camera, X, User, Mail, Phone, MessageSquare, Clock, MapPin, DollarSign } from 'lucide-react';
import { collection, getDocs, addDoc, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseConfig'; // Import your Firebase config
import './PhotographyBookingSystem.css';

const PhotographyBookingSystem = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookingsData, setBookingsData] = useState({});
  const [servicePackages, setServicePackages] = useState([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    date: '',
    timeSlot: '',
    fullName: '',
    email: '',
    phone: '',
    eventType: '',
    location: '',
    duration: '',
    message: ''
  });

  // Business contact information
  const businessInfo = {
    phone: '+213 552 05 78 66',
    whatsapp: '+213 552 05 78 66', // Without spaces and + for WhatsApp URL
    ccpNumber: 'CCP: 0012345678 - Key: 25'
  };

  // Time slots
  const timeSlots = [
    '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'
  ];

  // Load service packages from Firestore
  useEffect(() => {
    const loadServicePackages = async () => {
      try {
        const packagesRef = collection(db, 'servicePackages');
        const packagesSnapshot = await getDocs(packagesRef);
        const packages = packagesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setServicePackages(packages);
      } catch (error) {
        console.error('Error loading service packages:', error);
        // Fallback to default packages if Firestore fails
        setServicePackages([
          { id: 'portrait', name: 'Portrait Session', duration: '1-2 hours', price: 15000 },
          { id: 'wedding', name: 'Wedding Photography', duration: '6-8 hours', price: 80000 },
          { id: 'event', name: 'Event Photography', duration: '3-5 hours', price: 40000 },
          { id: 'product', name: 'Product Photography', duration: '2-3 hours', price: 25000 },
          { id: 'family', name: 'Family Session', duration: '1-2 hours', price: 20000 }
        ]);
      }
    };

    loadServicePackages();
  }, []);

  // Load bookings from Firestore in real-time
  useEffect(() => {
    const loadBookings = () => {
      try {
        const bookingsRef = collection(db, 'bookings');
        const bookingsQuery = query(
          bookingsRef,
          orderBy('date', 'asc')
        );

        // Set up real-time listener
        const unsubscribe = onSnapshot(bookingsQuery, (snapshot) => {
          const bookings = {};
          snapshot.docs.forEach(doc => {
            const booking = doc.data();
            bookings[booking.date] = booking.status || 'booked';
          });
          setBookingsData(bookings);
          setLoading(false);
        });

        return unsubscribe;
      } catch (error) {
        console.error('Error loading bookings:', error);
        setLoading(false);
      }
    };

    const unsubscribe = loadBookings();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const handleDateClick = (day) => {
    if (!day || day.status !== 'available') return;
    
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day.day);
    const formattedDate = clickedDate.toISOString().split('T')[0];
    
    setSelectedDate(formattedDate);
    setBookingForm(prev => ({ ...prev, date: formattedDate }));
    setShowBookingModal(true);
  };

  const generateCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    
    const calendar = [];
    let currentWeek = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      currentWeek.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayDate = new Date(year, month, day);
      const today = new Date();
      const isPastDate = dayDate < today.setHours(0, 0, 0, 0);
      const dateString = dayDate.toISOString().split('T')[0];
      
      // Check if this day is booked
      const bookingStatus = bookingsData[dateString];
      let status = 'available';
      
      if (isPastDate) {
        status = 'past';
      } else if (bookingStatus) {
        status = bookingStatus;
      }
      
      currentWeek.push({
        day,
        status,
        isToday: new Date().toDateString() === dayDate.toDateString(),
        isPast: isPastDate,
        fullDate: dayDate
      });
      
      if (currentWeek.length === 7) {
        calendar.push(currentWeek);
        currentWeek = [];
      }
    }
    
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      calendar.push(currentWeek);
    }
    
    return calendar;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setBookingForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBookingSubmit = async () => {
    // Validate required fields
    if (!bookingForm.fullName || !bookingForm.email || !bookingForm.phone || !bookingForm.eventType || !bookingForm.timeSlot) {
      alert('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);

    try {
      // Get selected service package details
      const selectedPackage = servicePackages.find(pkg => pkg.id === bookingForm.eventType);
      
      // Create booking document
      const bookingData = {
        ...bookingForm,
        status: 'pending',
        serviceName: selectedPackage?.name || '',
        servicePrice: selectedPackage?.price || 0,
        serviceDuration: selectedPackage?.duration || '',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Add to Firestore
      await addDoc(collection(db, 'bookings'), bookingData);

      alert('Booking request submitted successfully! We will contact you within 24 hours to confirm your session.');
      
      // Reset form and close modal
      setBookingForm({
        date: '',
        timeSlot: '',
        fullName: '',
        email: '',
        phone: '',
        eventType: '',
        location: '',
        duration: '',
        message: ''
      });
      setShowBookingModal(false);
    } catch (error) {
      console.error('Error submitting booking:', error);
      alert('Error submitting booking. Please try again or contact us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppContact = () => {
    const selectedPackage = servicePackages.find(pkg => pkg.id === bookingForm.eventType);
    const message = encodeURIComponent(
      `Hello! I'm interested in booking a photography session.\n\n` +
      `Service: ${selectedPackage?.name || 'Photography Session'}\n` +
      `Date: ${bookingForm.date || 'To be discussed'}\n` +
      `Time: ${bookingForm.timeSlot || 'To be discussed'}\n` +
      `Name: ${bookingForm.fullName || 'To be provided'}\n\n` +
      `Please contact me to discuss the details and confirm availability.`
    );
    
    window.open(`https://wa.me/${businessInfo.whatsapp}?text=${message}`, '_blank');
  };

  const handleCallNow = () => {
    window.open(`tel:${businessInfo.phone}`, '_self');
  };

  const calendar = generateCalendar();
  const selectedPackage = servicePackages.find(pkg => pkg.id === bookingForm.eventType);


  return (
    <div className="booking-container">
      {/* Header */}
      <div className="header">
        <div className="header-title">
          <Camera className="camera-icon" />
          <h1>PHOTOGRAPHY</h1>
        </div>
        <p>Book your photography session - Check availability and reserve your date</p>
        
        {/* Contact Info */}
        <div className="contact-info">
          <div className="contact-item">
            <Phone className="icon-sm" />
            <span>{businessInfo.phone}</span>
          </div>
          <div className="contact-item">
            <DollarSign className="icon-sm" />
            <span>{businessInfo.ccpNumber}</span>
          </div>
        </div>

        {/* Quick Contact Buttons */}
        <div className="quick-contact">
          <button 
            className="contact-button whatsapp-button"
            onClick={handleWhatsAppContact}
            title="Contact via WhatsApp"
          >
            <MessageSquare className="icon-sm" />
            WhatsApp
          </button>
          <button 
            className="contact-button call-button"
            onClick={handleCallNow}
            title="Call Now"
          >
            <Phone className="icon-sm" />
            Call Now
          </button>
        </div>
      </div>

      {/* Calendar Section */}
      <div className="card">
        <div className="calendar-header">
          <div className="calendar-title">
            <Calendar className="calendar-icon" />
            <h3>Availability Calendar</h3>
          </div>
          
          <div className="calendar-navigation">
            <button 
              className="nav-button"
              onClick={() => navigateMonth('prev')}
            >
              <ChevronLeft className="icon" />
            </button>
            
            <div className="month-display">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </div>
            
            <button 
              className="nav-button"
              onClick={() => navigateMonth('next')}
            >
              <ChevronRight className="icon" />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="legend">
          <div className="legend-item">
            <div className="legend-color available"></div>
            <span className="legend-text">Available</span>
          </div>
          <div className="legend-item">
            <div className="legend-color booked"></div>
            <span className="legend-text">Booked</span>
          </div>
          <div className="legend-item">
            <div className="legend-color pending"></div>
            <span className="legend-text">Pending</span>
          </div>
          <div className="legend-item">
            <div className="legend-color past"></div>
            <span className="legend-text">Past</span>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="calendar-grid">
          {/* Day headers */}
          {dayNames.map(day => (
            <div key={day} className="day-header">
              {day}
            </div>
          ))}

          {/* Calendar days */}
          {calendar.map((week, weekIndex) => 
            week.map((day, dayIndex) => (
              <div
                key={`${weekIndex}-${dayIndex}`}
                className={`calendar-day ${day ? day.status : ''} ${day?.isToday ? 'today' : ''}`}
                title={day ? `${day.day} - ${day.status === 'available' ? 'Available (Click to book)' : day.status}` : ''}
                onClick={() => handleDateClick(day)}
              >
                {day && (
                  <>
                    <span className="day-number">{day.day}</span>
                    <div className={`status-dot ${day.status}`}></div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Service Packages */}
      <div className="card">
        <h3 className="calendar-title">
          <span>Photography Services</span>
        </h3>
        {servicePackages.length === 0 ? (
          <div className="loading-services">
            <p>Loading services...</p>
          </div>
        ) : (
          <div className="services-grid">
            {servicePackages.map(pkg => (
              <div key={pkg.id} className="service-card">
                <h4 className="service-name">{pkg.name}</h4>
                <p className="service-duration">
                  <Clock className="icon-sm" />
                  {pkg.duration}
                </p>
                <p className="service-price">DZD {pkg.price?.toLocaleString()}</p>
                {pkg.description && (
                  <p className="service-description">{pkg.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="modal-overlay">
          <div className="modal-content scale-in">
            <div className="modal-header">
              <h3 className="modal-title">Book Photography Session</h3>
              <button 
                className="close-button"
                onClick={() => setShowBookingModal(false)}
                disabled={submitting}
              >
                <X className="icon" />
              </button>
            </div>

            <div className="modal-body">
              {/* Date */}
              <div className="form-group">
                <label className="form-label">
                  Selected Date *
                </label>
                <input
                  type="date"
                  name="date"
                  value={bookingForm.date}
                  onChange={handleInputChange}
                  required
                  className="form-input"
                  min={new Date().toISOString().split('T')[0]}
                  disabled={submitting}
                />
              </div>

              {/* Time Slot */}
              <div className="form-group">
                <label className="form-label">
                  Preferred Time *
                </label>
                <select
                  name="timeSlot"
                  value={bookingForm.timeSlot}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                  disabled={submitting}
                >
                  <option value="">Select a time</option>
                  {timeSlots.map(time => (
                    <option key={time} value={time}>{time}</option>
                  ))}
                </select>
              </div>

              {/* Full Name */}
              <div className="form-group">
                <label className="form-label">
                  <User className="icon-sm" style={{ display: 'inline', marginRight: '4px' }} />
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={bookingForm.fullName}
                  onChange={handleInputChange}
                  required
                  className="form-input"
                  placeholder="Your full name"
                  disabled={submitting}
                />
              </div>

              {/* Email */}
              <div className="form-group">
                <label className="form-label">
                  <Mail className="icon-sm" style={{ display: 'inline', marginRight: '4px' }} />
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  value={bookingForm.email}
                  onChange={handleInputChange}
                  required
                  className="form-input"
                  placeholder="your.email@example.com"
                  disabled={submitting}
                />
              </div>

              {/* Phone */}
              <div className="form-group">
                <label className="form-label">
                  <Phone className="icon-sm" style={{ display: 'inline', marginRight: '4px' }} />
                  Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={bookingForm.phone}
                  onChange={handleInputChange}
                  required
                  className="form-input"
                  placeholder="+213 XXX XXX XXX"
                  disabled={submitting}
                />
              </div>

              {/* Event Type */}
              <div className="form-group">
                <label className="form-label">
                  <Camera className="icon-sm" style={{ display: 'inline', marginRight: '4px' }} />
                  Photography Service *
                </label>
                <select
                  name="eventType"
                  value={bookingForm.eventType}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                  disabled={submitting}
                >
                  <option value="">Select a service</option>
                  {servicePackages.map(pkg => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} - DZD {pkg.price?.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <div className="form-group">
                <label className="form-label">
                  <MapPin className="icon-sm" style={{ display: 'inline', marginRight: '4px' }} />
                  Location
                </label>
                <input
                  type="text"
                  name="location"
                  value={bookingForm.location}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Where should the session take place?"
                  disabled={submitting}
                />
              </div>

              {/* Message */}
              <div className="form-group">
                <label className="form-label">
                  <MessageSquare className="icon-sm" style={{ display: 'inline', marginRight: '4px' }} />
                  Additional Details
                </label>
                <textarea
                  name="message"
                  value={bookingForm.message}
                  onChange={handleInputChange}
                  rows={3}
                  className="form-textarea"
                  placeholder="Any special requests or details about your session..."
                  disabled={submitting}
                />
              </div>

              {/* CCP Payment Info */}
              <div className="payment-info">
                <h4>Payment Information</h4>
                <p className="ccp-info">
                  <DollarSign className="icon-sm" />
                  {businessInfo.ccpNumber}
                </p>
                <p className="payment-note">
                  Payment can be made via CCP transfer or in person during the session.
                </p>
              </div>

              {/* Price Summary */}
              {selectedPackage && (
                <div className="booking-summary">
                  <h4 className="summary-title">Booking Summary</h4>
                  <div className="summary-details">
                    <div className="summary-row">
                      <span>Service:</span>
                      <span>{selectedPackage.name}</span>
                    </div>
                    <div className="summary-row">
                      <span>Duration:</span>
                      <span>{selectedPackage.duration}</span>
                    </div>
                    <div className="summary-row summary-total">
                      <span>Total:</span>
                      <span>DZD {selectedPackage.price?.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="button-group">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowBookingModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={handleBookingSubmit}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Booking'}
                </button>
              </div>

              {/* Quick Contact in Modal */}
              <div className="modal-contact">
                <p>Or contact us directly:</p>
                <div className="modal-contact-buttons">
                  <button 
                    className="contact-button whatsapp-button small"
                    onClick={handleWhatsAppContact}
                    disabled={submitting}
                  >
                    <MessageSquare className="icon-sm" />
                    WhatsApp
                  </button>
                  <button 
                    className="contact-button call-button small"
                    onClick={handleCallNow}
                    disabled={submitting}
                  >
                    <Phone className="icon-sm" />
                    Call
                  </button>
                </div>
              </div>

              {/* Disclaimer */}
              <p className="disclaimer">
                This is a booking request. We'll contact you within 24 hours to confirm availability and finalize details.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotographyBookingSystem;