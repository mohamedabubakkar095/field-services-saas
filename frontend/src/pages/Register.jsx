import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'CUSTOMER',
    phone: '',
    specialization: '',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/register/', formData);
      alert('Account created! Please login.');
      navigate('/login');
    } catch (err) {
      setError(JSON.stringify(err.response?.data || 'Registration failed'));
    }
  };

  return (
    <div style={{ maxWidth: '420px', margin: '40px auto' }}>
      <h2>Create Account</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input
          type="text"
          placeholder="Username"
          required
          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
        />
        <input
          type="email"
          placeholder="Email"
          required
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        />
        <input
          type="password"
          placeholder="Password (min 6 chars)"
          required
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        />
        <input
          type="text"
          placeholder="Phone Number"
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        />
        <select
          value={formData.role}
          onChange={(e) => setFormData({ ...formData, role: e.target.value })}
        >
          <option value="CUSTOMER">Customer (Request Service)</option>
          <option value="TECHNICIAN">Field Technician (Execute Jobs)</option>
          <option value="MANAGER">Operations Manager (Dispatch & Analytics)</option>
        </select>

        {formData.role === 'TECHNICIAN' && (
          <input
            type="text"
            placeholder="Specialization (e.g., AC Repair, Electrical)"
            required
            onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
          />
        )}

        <button type="submit">Register</button>
      </form>
    </div>
  );
}