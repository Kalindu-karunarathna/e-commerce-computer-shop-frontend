
import './index.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import HomePage from './pages/homePage'
import LoginPage from './pages/loginPage'
import RegisterPage from './pages/registerPage'
import AdminPage from './pages/adminPage'
import { Toaster } from 'react-hot-toast'
import { GoogleOAuthProvider } from '@react-oauth/google';
import ForgetPassword from './pages/forgetPasswordPage'
import env from './config/env'
import ConfigError from './components/ConfigError'
import { AuthProvider } from './context/AuthContext'


function App() {
  if (!env.BACKEND_URL) {
    return <ConfigError missingVariables={['VITE_BACKEND_URL']} />;
  }

  const appContent = (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right"/>

        <div className='w-full h-screen bg-primary'>
          <Routes path="/">
                <Route path = "/*" element={<HomePage/>}/>
                <Route path = "login" element={<LoginPage/>}/>
                <Route path = "register" element={<RegisterPage/>}/>
                <Route path = "admin/*" element={<AdminPage/>}/>
                <Route path = "forgot-password" element={<ForgetPassword/>}/>
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );

  if (!env.GOOGLE_CLIENT_ID) {
    return appContent;
  }

  return (
    <GoogleOAuthProvider clientId={env.GOOGLE_CLIENT_ID}>
      {appContent}
    </GoogleOAuthProvider>
  );
}

export default App
