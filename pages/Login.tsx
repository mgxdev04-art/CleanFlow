import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { Button, Input, Card } from '../components/Common';
import { Shirt } from 'lucide-react';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('admin@cleanflow.com');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState('');
  const { login } = useStore();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(email, password)) {
      navigate('/');
    } else {
      setError('Invalid email or password');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-600 text-white mb-4">
            <Shirt className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">CleanFlow Laundry</h1>
          <p className="text-slate-600 mt-2">Sign in to manage your business</p>
        </div>
        
        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <div className="text-red-600 text-sm bg-red-50 p-3 rounded-md border border-red-200">{error}</div>}
            
            <Button type="submit" className="w-full" size="lg">
              Sign In
            </Button>

            <div className="mt-4 p-4 bg-slate-50 rounded-md text-xs text-slate-500">
              <p className="font-semibold mb-2">Demo Credentials (Multi-Tenant):</p>
              
              <div className="mb-2">
                <p className="font-medium text-slate-700">Business 1: CleanFlow Laundry</p>
                <p>Admin: admin@cleanflow.com / password</p>
                <p>Staff: staff@cleanflow.com / password</p>
              </div>

              <div>
                <p className="font-medium text-slate-700">Business 2: City Wash & Go</p>
                <p>Owner: bob@citywash.com / password</p>
              </div>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};