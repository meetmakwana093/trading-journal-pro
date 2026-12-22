import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const EconomicCalendar = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filteredEvents, setFilteredEvents] = useState([]);

  useEffect(() => {
    // Fetch economic calendar events
    const fetchEvents = async () => {
      setLoading(true);
      try {
        // In a real app, this would fetch from an API
        const mockEvents = [
          { id: 1, title: 'US Non-Farm Payrolls', time: '08:30', date: '2024-01-12', impact: 'High', currency: 'USD' },
          { id: 2, title: 'CPI Inflation Rate', time: '08:30', date: '2024-01-12', impact: 'High', currency: 'USD' },
          { id: 3, title: 'FOMC Rate Decision', time: '14:00', date: '2024-01-31', impact: 'High', currency: 'USD' },
          { id: 4, title: 'GBP CPI', time: '09:30', date: '2024-01-19', impact: 'Medium', currency: 'GBP' },
          { id: 5, title: 'Eurozone GDP', time: '09:00', date: '2024-01-30', impact: 'High', currency: 'EUR' },
          { id: 6, title: 'BoE Financial Stability Report', time: '11:00', date: '2024-01-19', impact: 'Medium', currency: 'GBP' },
        ];
        setEvents(mockEvents);
        setFilteredEvents(mockEvents);
      } catch (err) {
        console.error('Failed to fetch economic calendar:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const [selectedImpact, setSelectedImpact] = useState('All');

  const filtered = events.filter(e => {
    const dateMatch = e.date === selectedDate;
    const impactMatch = selectedImpact === 'All' || e.impact === selectedImpact;
    return dateMatch && impactMatch;
  });

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setFilteredEvents(events.filter(e => e.date === date));
  };

  const handleImpactFilter = (impact) => {
    setSelectedImpact(impact);
    setFilteredEvents(events.filter(e => e.impact === impact || selectedImpact === 'All'));
  };

  if (loading) {
    return (
      <motion.div style={{ padding: '40px', textAlign: 'center', color: '#7a7a7a' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📅</div>
        <p>Loading economic calendar...</p>
      </motion.div>
    );
  }

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0' }}>
            📅 Economic Calendar
          </h1>
          <p style={{ color: '#7a7a7a', margin: '8px 0 0 0', fontSize: '0.9rem' }}>
            Upcoming economic events and indicators
          </p>
        </div>

        {/* Filter Controls */}
        <div style={{ background: '#1a1817', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <select
              style={{
                background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0',
                padding: '10px 16px', borderRadius: '10px', fontSize: '0.85rem', minWidth: '150px'
              }}
              onChange={(e) => handleDateChange(e.target.value)}
            >
              <option value="">All Dates</option>
              {[...new Set(events.map(e => e.date))].sort().map(date => (
                <option key={date} value={date}>{new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</option>
              ))}
            </select>

            <select
              style={{
                background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0',
                padding: '10px 16px', borderRadius: '10px', fontSize: '0.85rem', minWidth: '120px'
              }}
              onChange={(e) => handleImpactFilter(e.target.value)}
            >
              <option value="All">Impact: All</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
            </select>
          </div>
        </div>

        {/* Events List */}
        {filteredEvents.length > 0 ? (
          <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px' }}>Time</th>
                  <th style={{ padding: '12px 16px' }}>Event</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left' }}>Impact</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left' }}>Currency</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((event, i) => (
                  <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '12px 16px' }}>{event.time}</td>
                    <td style={{ padding: '12px 16x', color: '#f0f0f0' }}>{event.title}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        padding: '4px 8px', borderRadius: '4px',
                        fontSize: '0.65rem', fontWeight: '600',
                        color: event.impact === 'High' ? '#e03e3e' : '#f2994a'
                      }}>
                        {event.impact}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16x' }}>{event.currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '32px', textAlign: 'center', color: '#7a7a7a' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📅</div>
            <p>No events scheduled for this date</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default EconomicCalendar;