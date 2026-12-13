import './index.css'
import { Routes, Route } from 'react-router';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TodosPage from './pages/TodosPage';
import RecycleBinPage from './pages/RecycleBinPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import RequireAuth from './components/RequireAuth';
import Header from './shared/Header';

function App() {
  return (
    <div className="app-shell">
      <Header/>
      <Routes>
        <Route path='/' element={<HomePage />}/>
        <Route path='/about' element={<AboutPage />}/>
        <Route path='/login' element={<LoginPage />}/>
        <Route path='/register' element={<RegisterPage />}/>
        <Route path='/todos' element={<RequireAuth><TodosPage /></RequireAuth>}/>
        <Route path='/recycle-bin' element={<RequireAuth><RecycleBinPage /></RequireAuth>}/>
        <Route path='/profile' element={<RequireAuth><ProfilePage /></RequireAuth>}/>
        <Route path='*' element={<NotFoundPage />}/>
      </Routes>
    </div>
  );
}

export default App;
