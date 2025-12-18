import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8080';

function App() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });

  const login = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, loginForm);
      setUser(response.data.user);
      localStorage.setItem('token', response.data.token);
      fetchOrders();
    } catch (error) {
      alert('Login failed');
    }
  };

  const createOrder = async () => {
    try {
      const response = await axios.post(`${API_BASE}/orders`, 
        { items: [{ name: 'Sample Product', price: 99.99 }] },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }}
      );
      alert('Order created successfully!');
      fetchOrders();
    } catch (error) {
      alert('Order creation failed');
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API_BASE}/orders`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error('Failed to fetch orders');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchOrders();
    }
  }, []);

  if (!user) {
    return (
      <div className="App">
        <h1>E-Commerce Microservices Demo</h1>
        <form onSubmit={login}>
          <input
            type="email"
            placeholder="Email"
            value={loginForm.email}
            onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={loginForm.password}
            onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
            required
          />
          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div className="App">
      <h1>Welcome, {user.email}</h1>
      <button onClick={createOrder}>Create Order</button>
      <button onClick={() => { setUser(null); localStorage.removeItem('token'); }}>Logout</button>
      
      <h2>Your Orders</h2>
      {orders.map(order => (
        <div key={order.id} className="order">
          <p>Order ID: {order.id}</p>
          <p>Status: {order.status}</p>
          <p>Total: ${order.total}</p>
        </div>
      ))}
    </div>
  );
}

export default App;