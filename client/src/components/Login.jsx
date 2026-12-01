import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import google from '../assets/google-logo.svg';
import { validateForm } from '../utils/validateForm';
import { loginSchema } from '../schemas/auth';
import toast from 'react-hot-toast';
// Optional shared demo account (a normal, non-admin user). The button shows only when both are set.
const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL;
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD;

const Login = () => {
  const login = useAuthStore((s) => s.login);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname || '/';

  const handleLogin = async (event) => {
    event.preventDefault();
    const { data, errors } = validateForm(loginSchema, Object.fromEntries(new FormData(event.target)));
    setFieldErrors(errors || {});
    if (errors) return;
    setError('');

    try {
      await login(data.email, data.password);
      toast.success("Logged in");
      navigate(from, { replace: true });
    } catch (error) {
      setError("Email or Password is not correct");
    }
  };
  const handleDemo = async () => {
    setError('');
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      navigate(from, { replace: true });
    } catch {
      setError('The demo account is not available right now.');
    }
  };

  const handleRegister = async () => {
    try {
      await loginWithGoogle();
      toast.success('Logged in');
      navigate(from, { replace: true });
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-6 flex flex-col justify-center sm:py-12">
      <div className="relative py-3 sm:max-w-xl sm:mx-auto">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-300 to-blue-600 shadow-lg transform -skew-y-6 sm:skew-y-0 sm:-rotate-6 sm:rounded-3xl"></div>
        <div className="relative px-4 py-10 bg-white shadow-lg sm:rounded-3xl sm:p-20">
          <div className="max-w-md mx-auto">
            <div>
              <h1 className="text-2xl font-semibold">Login Form</h1>
            </div>
            <div className="divide-y divide-gray-200">
              <form onSubmit={handleLogin} className="py-8 text-base leading-6 space-y-4 text-gray-700 sm:text-lg sm:leading-7">
                <div className="relative">
                  <input id="email" name="email" type="text" aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? 'email-error' : undefined} className="peer h-10 w-full border-b-2 border-gray-300 text-gray-900 focus:outline-none focus:border-rose-600" placeholder="Email address" />
                  {fieldErrors.email && <p id="email-error" className="text-red-600 text-sm">{fieldErrors.email}</p>}
                </div>
                <div className="relative">
                  <input id="password" name="password" type="password" aria-invalid={!!fieldErrors.password} aria-describedby={fieldErrors.password ? 'password-error' : undefined} className="peer h-10 w-full border-b-2 border-gray-300 text-gray-900 focus:outline-none focus:border-rose-600" placeholder="Password" />
                  {fieldErrors.password && <p id="password-error" className="text-red-600 text-sm">{fieldErrors.password}</p>}
                </div>
                {error && <p className='text-red-600'>{error}</p>}
                <p>If you don&apos;t have an account. Please <Link to="/sign-up" className="text-blue-600 underline">Sign Up</Link> Here</p>
                <div className="relative">
                  <button className="bg-blue-500 text-white rounded-md px-6 py-2">Login</button>
                </div>
              </form>
            </div>
          </div>
          <hr />
          {DEMO_EMAIL && DEMO_PASSWORD && (
            <button type="button" onClick={handleDemo} className="bg-gray-800 text-white rounded-md px-6 py-2">Try the demo account</button>
          )}
          <div className='flex w-full items-center flex-col mt-5 gap-3'>
            <button onClick={handleRegister}><img src={google} alt="" className='w-12 h-12 inline-block' />Login with Google</button>
          </div>
          <div className='mt-4 text-center'>
            <button
              onClick={() => navigate("/")}
              className='text-gray-500 underline hover:text-gray-800'
            >
              Browse as guest
            </button>
            <p className='text-sm text-gray-500 mt-1'>Browse the shop without an account. You need to log in to buy.</p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;
