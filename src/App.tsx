import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import QuickContactPage from './pages/QuickContactPage';
import ContactPage from './pages/ContactPage';
import DemoLabPage from './pages/DemoLabPage';
import ShowroomPage from './pages/ShowroomPage';
import NotFoundPage from './pages/NotFoundPage';
import ErrorBoundary from './components/ErrorBoundary';
import SiteError from './components/SiteError';

function App() {
  return (
    <ErrorBoundary fallback={() => <SiteError />}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="privacy" element={<PrivacyPolicyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="quick-contact" element={<QuickContactPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="demo-lab" element={<DemoLabPage />} />
          <Route path="showroom" element={<ShowroomPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export default App;
