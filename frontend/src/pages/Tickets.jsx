import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Tickets() {
  const [tickets, setTickets] = useState([]);
  const role = localStorage.getItem('user_role');

  const fetchTickets = async () => {
    try {
      const res = await api.get('/dispatch/tickets/');
      setTickets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const updateStatus = async (ticketId, newStatus) => {
    try {
      await api.patch(`/dispatch/tickets/${ticketId}/status/`, { status: newStatus });
      fetchTickets();
    } catch (err) {
      alert(err.response?.data?.detail || 'Status update failed');
    }
  };

  return (
    <div style={{ maxWidth: '850px', margin: '24px auto', padding: '0 16px' }}>
      <h2>{role === 'TECHNICIAN' ? 'My Assigned Field Jobs' : 'My Service Tickets'}</h2>
      {tickets.length === 0 ? (
        <p>No tickets found.</p>
      ) : (
        <div style={{ display: 'grid', gap: '14px' }}>
          {tickets.map((t) => (
            <div key={t.id} style={{ border: '1px solid #ccc', padding: '16px', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>Ticket #{t.id} — {t.service_name}</strong>
                <span>Status: <strong>{t.status}</strong></span>
              </div>
              <p>Date: <strong>{t.scheduled_date}</strong> | Time: {t.start_time} - {t.end_time}</p>
              <p>Address: {t.address}</p>
              <p>Technician: <strong>{t.technician_name || 'Awaiting Dispatch'}</strong></p>

              {/* Technician FSM Action Buttons */}
              {role === 'TECHNICIAN' && (
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                  {t.status === 'ASSIGNED' && (
                    <button onClick={() => updateStatus(t.id, 'IN_PROGRESS')}>Start Job</button>
                  )}
                  {t.status === 'IN_PROGRESS' && (
                    <button onClick={() => updateStatus(t.id, 'COMPLETED')}>Complete Job</button>
                  )}
                </div>
              )}

              {/* Customer Cancel Button */}
              {role === 'CUSTOMER' && t.status === 'REQUESTED' && (
                <button onClick={() => updateStatus(t.id, 'CANCELLED')} style={{ marginTop: '10px' }}>
                  Cancel Request
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}