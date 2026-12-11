import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function ManagerDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [selectedTech, setSelectedTech] = useState({});
  const [serviceForm, setServiceForm] = useState({
    name: '',
    category: '',
    description: '',
    base_price: '',
    estimated_duration_mins: 60,
  });

  const loadDashboardData = async () => {
    try {
      const [analyticsRes, ticketsRes, techRes] = await Promise.all([
        api.get('/dispatch/analytics/'),
        api.get('/dispatch/tickets/'),
        api.get('/auth/technicians/'),
      ]);
      setAnalytics(analyticsRes.data);
      setTickets(ticketsRes.data);
      setTechnicians(techRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleCreateService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/services/', serviceForm);
      alert('New service added to catalog!');
      setServiceForm({ name: '', category: '', description: '', base_price: '', estimated_duration_mins: 60 });
    } catch (err) {
      alert('Failed to create service');
    }
  };

  const handleAssignTechnician = async (ticketId) => {
    const techId = selectedTech[ticketId];
    if (!techId) {
      alert('Select a technician first');
      return;
    }
    try {
      await api.patch(`/dispatch/tickets/${ticketId}/assign/`, { technician_id: techId });
      alert('Technician assigned successfully!');
      loadDashboardData();
    } catch (err) {
      // Displays backend slot-conflict error!
      alert(err.response?.data?.detail || 'Assignment failed');
    }
  };

  return (
    <div style={{ maxWidth: '980px', margin: '24px auto', padding: '0 16px' }}>
      <h2>Operations Control Center</h2>

      {/* 1. Live ORM Analytics Cards */}
      {analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          <div style={{ border: '1px solid #ccc', padding: '12px', borderRadius: '8px' }}>
            <small>Total Tickets</small>
            <h3>{analytics.summary.total_tickets}</h3>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '12px', borderRadius: '8px' }}>
            <small>Pending Dispatch</small>
            <h3>{analytics.summary.requested}</h3>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '12px', borderRadius: '8px' }}>
            <small>Completed Jobs</small>
            <h3>{analytics.summary.completed}</h3>
          </div>
          <div style={{ border: '1px solid #28a745', padding: '12px', borderRadius: '8px' }}>
            <small>Completed Revenue</small>
            <h3>₹{analytics.summary.total_revenue || 0}</h3>
          </div>
        </div>
      )}

      {/* 2. Technician Dispatch Board */}
      <h3>Dispatch Queue</h3>
      <div style={{ display: 'grid', gap: '12px', marginBottom: '28px' }}>
        {tickets.map((t) => (
          <div key={t.id} style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>Ticket #{t.id}: {t.service_name} (₹{t.service_price})</strong>
              <span>Status: <strong>{t.status}</strong></span>
            </div>
            <p style={{ margin: '6px 0' }}>
              Date: <strong>{t.scheduled_date}</strong> | Slot: {t.start_time} - {t.end_time} | Customer: {t.customer_email}
            </p>
            <p style={{ margin: '4px 0', fontSize: '14px' }}>Address: {t.address}</p>
            <p style={{ margin: '4px 0' }}>Assigned Technician: <strong>{t.technician_name || 'Unassigned'}</strong></p>

            {(t.status === 'REQUESTED' || t.status === 'ASSIGNED') && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <select
                  value={selectedTech[t.id] || ''}
                  onChange={(e) => setSelectedTech({ ...selectedTech, [t.id]: e.target.value })}
                >
                  <option value="">-- Select Technician --</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.username} ({tech.specialization})
                    </option>
                  ))}
                </select>
                <button onClick={() => handleAssignTechnician(t.id)}>Dispatch Technician</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 3. Publish New Service */}
      <div style={{ border: '1px solid #ccc', padding: '16px', borderRadius: '8px' }}>
        <h3>Add Service to Catalog</h3>
        <form onSubmit={handleCreateService} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input
            type="text"
            placeholder="Service Name (e.g., Split AC Gas Refill)"
            required
            value={serviceForm.name}
            onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
          />
          <input
            type="text"
            placeholder="Category (e.g., HVAC, Plumbing)"
            required
            value={serviceForm.category}
            onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
          />
          <textarea
            placeholder="Description"
            value={serviceForm.description}
            onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
          />
          <input
            type="number"
            placeholder="Base Price (₹)"
            required
            value={serviceForm.base_price}
            onChange={(e) => setServiceForm({ ...serviceForm, base_price: e.target.value })}
          />
          <input
            type="number"
            placeholder="Duration (minutes)"
            required
            value={serviceForm.estimated_duration_mins}
            onChange={(e) => setServiceForm({ ...serviceForm, estimated_duration_mins: e.target.value })}
          />
          <button type="submit">Publish Service</button>
        </form>
      </div>
    </div>
  );
}