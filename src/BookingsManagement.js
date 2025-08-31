import React, { useState, useEffect } from 'react';
import { Calendar, Search, Filter, MoreVertical, Eye, Edit, Trash2, Check, X, Clock, Phone, Mail, MapPin, Camera, DollarSign, MessageSquare, Download, RefreshCw } from 'lucide-react';
import { collection, onSnapshot, query, orderBy, updateDoc, deleteDoc, doc, where } from 'firebase/firestore';
import { db } from './firebaseConfig';
import './BookingsManagement.css';

const BookingsManagement = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingBooking, setDeletingBooking] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(null);

  useEffect(() => {
    const loadBookings = () => {
      try {
        const bookingsRef = collection(db, 'bookings');
        const bookingsQuery = query(bookingsRef, orderBy('createdAt', 'desc'));

        const unsubscribe = onSnapshot(bookingsQuery, (snapshot) => {
          const bookingsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate?.() || new Date(doc.data().createdAt),
            updatedAt: doc.data().updatedAt?.toDate?.() || new Date(doc.data().updatedAt)
          }));
          
          setBookings(bookingsData);
          setFilteredBookings(bookingsData);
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

  useEffect(() => {
    let filtered = bookings;

    if (searchTerm) {
      filtered = filtered.filter(booking =>
        booking.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.phone?.includes(searchTerm) ||
        booking.serviceName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(booking => booking.status === statusFilter);
    }

    if (dateFilter !== 'all') {
      const today = new Date();
      const filterDate = new Date();

      switch (dateFilter) {
        case 'today':
          filtered = filtered.filter(booking => {
            const bookingDate = new Date(booking.date);
            return bookingDate.toDateString() === today.toDateString();
          });
          break;
        case 'week':
          filterDate.setDate(today.getDate() + 7);
          filtered = filtered.filter(booking => {
            const bookingDate = new Date(booking.date);
            return bookingDate >= today && bookingDate <= filterDate;
          });
          break;
        case 'month':
          filterDate.setMonth(today.getMonth() + 1);
          filtered = filtered.filter(booking => {
            const bookingDate = new Date(booking.date);
            return bookingDate >= today && bookingDate <= filterDate;
          });
          break;
      }
    }

    setFilteredBookings(filtered);
  }, [bookings, searchTerm, statusFilter, dateFilter]);

  const updateBookingStatus = async (bookingId, newStatus) => {
    setUpdatingStatus(bookingId);
    try {
      const bookingRef = doc(db, 'bookings', bookingId);
      await updateDoc(bookingRef, {
        status: newStatus,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating booking status:', error);
      alert('Error updating booking status. Please try again.');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const deleteBooking = async (bookingId) => {
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
      setShowDeleteModal(false);
      setDeletingBooking(null);
    } catch (error) {
      console.error('Error deleting booking:', error);
      alert('Error deleting booking. Please try again.');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bms-status-confirmed';
      case 'pending':
        return 'bms-status-pending';
      case 'cancelled':
        return 'bms-status-cancelled';
      case 'completed':
        return 'bms-status-completed';
      default:
        return 'bms-status-default';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const exportBookings = () => {
    const csvContent = [
      ['Date', 'Time', 'Name', 'Email', 'Phone', 'Service', 'Price', 'Status', 'Location', 'Created At'].join(','),
      ...filteredBookings.map(booking => [
        booking.date,
        booking.timeSlot,
        booking.fullName,
        booking.email,
        booking.phone,
        booking.serviceName,
        booking.servicePrice,
        booking.status,
        booking.location || '',
        booking.createdAt.toLocaleDateString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bms-loading-container">
        <div className="bms-loading-spinner"></div>
        <span className="bms-loading-text">Loading bookings...</span>
      </div>
    );
  }

  return (
    <div className="bms-main-container">
      <div className="bms-header-section">
        <div className="bms-header-content">
          <h1 className="bms-main-title">Bookings Management</h1>
          <p className="bms-main-subtitle">Manage all photography session bookings</p>
        </div>
        <div className="bms-header-actions">
          <button onClick={exportBookings} className="bms-export-btn">
            <Download className="bms-btn-icon" />
            Export CSV
          </button>
          <button onClick={() => window.location.reload()} className="bms-refresh-btn">
            <RefreshCw className="bms-btn-icon" />
            Refresh
          </button>
        </div>
      </div>

      <div className="bms-filters-container">
        <div className="bms-filters-grid">
          <div className="bms-search-wrapper">
            <Search className="bms-search-icon" />
            <input
              type="text"
              placeholder="Search bookings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bms-search-input"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bms-filter-select"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bms-filter-select"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">Next 7 Days</option>
            <option value="month">Next 30 Days</option>
          </select>

          <div className="bms-results-count">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </div>
        </div>
      </div>

      <div className="bms-table-container">
        <div className="bms-table-wrapper">
          <table className="bms-bookings-table">
            <thead className="bms-table-header">
              <tr>
                <th className="bms-table-th">Client</th>
                <th className="bms-table-th">Service</th>
                <th className="bms-table-th">Date & Time</th>
                <th className="bms-table-th">Status</th>
                <th className="bms-table-th">Price</th>
                <th className="bms-table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="bms-table-body">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="bms-empty-row">
                    No bookings found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id} className="bms-table-row">
                    <td className="bms-table-cell">
                      <div className="bms-client-info">
                        <div className="bms-client-name">{booking.fullName}</div>
                        <div className="bms-client-email">{booking.email}</div>
                        <div className="bms-client-phone">{booking.phone}</div>
                      </div>
                    </td>
                    <td className="bms-table-cell">
                      <div className="bms-service-name">{booking.serviceName}</div>
                      <div className="bms-service-duration">{booking.serviceDuration}</div>
                    </td>
                    <td className="bms-table-cell">
                      <div className="bms-booking-date">{formatDate(booking.date)}</div>
                      <div className="bms-booking-time">{booking.timeSlot}</div>
                    </td>
                    <td className="bms-table-cell">
                      <span className={`bms-status-badge ${getStatusColor(booking.status)}`}>
                        {booking.status?.charAt(0).toUpperCase() + booking.status?.slice(1)}
                      </span>
                    </td>
                    <td className="bms-table-cell bms-price-cell">
                      DZD {booking.servicePrice?.toLocaleString()}
                    </td>
                    <td className="bms-table-cell">
                      <div className="bms-actions-container">
                        {booking.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateBookingStatus(booking.id, 'booked')}
                              disabled={updatingStatus === booking.id}
                              className="bms-action-btn bms-confirm-btn"
                              title="Confirm booking"
                            >
                              <Check className="bms-action-icon" />
                            </button>
                            <button
                              onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                              disabled={updatingStatus === booking.id}
                              className="bms-action-btn bms-cancel-btn"
                              title="Cancel booking"
                            >
                              <X className="bms-action-icon" />
                            </button>
                          </>
                        )}
                        
                        {booking.status === 'confirmed' && (
                          <button
                            onClick={() => updateBookingStatus(booking.id, 'booked')}
                            disabled={updatingStatus === booking.id}
                            className="bms-action-btn bms-complete-btn"
                            title="Mark as completed"
                          >
                            <Check className="bms-action-icon" />
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setSelectedBooking(booking);
                            setShowBookingModal(true);
                          }}
                          className="bms-action-btn bms-view-btn"
                          title="View details"
                        >
                          <Eye className="bms-action-icon" />
                        </button>

                        <button
                          onClick={() => {
                            setDeletingBooking(booking);
                            setShowDeleteModal(true);
                          }}
                          className="bms-action-btn bms-delete-btn"
                          title="Delete booking"
                        >
                          <Trash2 className="bms-action-icon" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showBookingModal && selectedBooking && (
        <div className="bms-modal-overlay">
          <div className="bms-modal-content">
            <div className="bms-modal-body">
              <div className="bms-modal-header">
                <h2 className="bms-modal-title">Booking Details</h2>
                <button onClick={() => setShowBookingModal(false)} className="bms-close-btn">
                  <X className="bms-close-icon" />
                </button>
              </div>

              <div className="bms-modal-grid">
                <div className="bms-client-section">
                  <h3 className="bms-section-title">Client Information</h3>
                  
                  <div className="bms-client-avatar-row">
                    <div className="bms-client-avatar">
                      <span className="bms-avatar-text">
                        {selectedBooking.fullName?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="bms-client-fullname">{selectedBooking.fullName}</div>
                    </div>
                  </div>

                  <div className="bms-contact-row">
                    <Mail className="bms-contact-icon" />
                    <span className="bms-contact-text">{selectedBooking.email}</span>
                  </div>

                  <div className="bms-contact-row">
                    <Phone className="bms-contact-icon" />
                    <span className="bms-contact-text">{selectedBooking.phone}</span>
                  </div>

                  {selectedBooking.location && (
                    <div className="bms-contact-row">
                      <MapPin className="bms-contact-icon" />
                      <span className="bms-contact-text">{selectedBooking.location}</span>
                    </div>
                  )}
                </div>

                <div className="bms-booking-section">
                  <h3 className="bms-section-title">Booking Information</h3>
                  
                  <div className="bms-booking-row">
                    <Camera className="bms-booking-icon" />
                    <div>
                      <div className="bms-booking-service">{selectedBooking.serviceName}</div>
                      <div className="bms-booking-duration">{selectedBooking.serviceDuration}</div>
                    </div>
                  </div>

                  <div className="bms-booking-row">
                    <Calendar className="bms-booking-icon" />
                    <span className="bms-booking-text">{formatDate(selectedBooking.date)}</span>
                  </div>

                  <div className="bms-booking-row">
                    <Clock className="bms-booking-icon" />
                    <span className="bms-booking-text">{selectedBooking.timeSlot}</span>
                  </div>

                  <div className="bms-booking-row">
                    <DollarSign className="bms-booking-icon" />
                    <span className="bms-booking-text">DZD {selectedBooking.servicePrice?.toLocaleString()}</span>
                  </div>

                  <div className="bms-booking-row">
                    <span className="bms-booking-label">Status:</span>
                    <span className={`bms-status-badge ${getStatusColor(selectedBooking.status)}`}>
                      {selectedBooking.status?.charAt(0).toUpperCase() + selectedBooking.status?.slice(1)}
                    </span>
                  </div>
                </div>
              </div>

              {selectedBooking.notes && (
                <div className="bms-notes-section">
                  <h3 className="bms-section-title">Special Notes</h3>
                  <div className="bms-notes-content">
                    <p className="bms-notes-text">{selectedBooking.notes}</p>
                  </div>
                </div>
              )}

              <div className="bms-timestamps-section">
                <div className="bms-timestamps-grid">
                  <div className="bms-timestamp-item">
                    <span className="bms-timestamp-label">Created:</span> {selectedBooking.createdAt?.toLocaleString()}
                  </div>
                  <div className="bms-timestamp-item">
                    <span className="bms-timestamp-label">Last Updated:</span> {selectedBooking.updatedAt?.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="bms-modal-actions">
                <button onClick={() => setShowBookingModal(false)} className="bms-modal-cancel-btn">
                  Close
                </button>
                
                {selectedBooking.status === 'pending' && (
                  <div className="bms-pending-actions">
                    <button
                      onClick={() => {
                        updateBookingStatus(selectedBooking.id, 'booked');
                        setShowBookingModal(false);
                      }}
                      className="bms-modal-confirm-btn"
                    >
                      Confirm Booking
                    </button>
                    <button
                      onClick={() => {
                        updateBookingStatus(selectedBooking.id, 'cancelled');
                        setShowBookingModal(false);
                      }}
                      className="bms-modal-reject-btn"
                    >
                      Cancel Booking
                    </button>
                  </div>
                )}

                {selectedBooking.status === 'confirmed' && (
                  <button
                    onClick={() => {
                      updateBookingStatus(selectedBooking.id, 'booked');
                      setShowBookingModal(false);
                    }}
                    className="bms-modal-complete-btn"
                  >
                    Mark as Completed
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && deletingBooking && (
        <div className="bms-modal-overlay">
          <div className="bms-delete-modal">
            <div className="bms-delete-modal-body">
              <div className="bms-delete-modal-header">
                <h2 className="bms-delete-modal-title">Delete Booking</h2>
                <button onClick={() => setShowDeleteModal(false)} className="bms-close-btn">
                  <X className="bms-close-icon" />
                </button>
              </div>
              
              <p className="bms-delete-modal-text">
                Are you sure you want to delete the booking for <strong>{deletingBooking.fullName}</strong>? 
                This action cannot be undone.
              </p>
              
              <div className="bms-delete-modal-actions">
                <button onClick={() => setShowDeleteModal(false)} className="bms-delete-cancel-btn">
                  Cancel
                </button>
                <button onClick={() => deleteBooking(deletingBooking.id)} className="bms-delete-confirm-btn">
                  Delete Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingsManagement;