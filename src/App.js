import { useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './components/HomePage';
import ScenesPage from './components/ScenesPage';

const isScenes = (pathname) => /^\/scenes\/?$/.test(pathname);

// Everything but the router, so tests can start on any page.
export function Site() {
  const { pathname, hash } = useLocation();
  const onScenes = isScenes(pathname);

  // Coming from another page, go to the section in the link, or to the top.
  useEffect(() => {
    const id = hash.slice(1);
    const section = id && document.getElementById(id);
    if (section) section.scrollIntoView({ behavior: 'instant' });
    else if (!id) window.scrollTo({ top: 0, behavior: 'instant' });
    // Links within a page are left to the browser.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      <Header onScenes={onScenes} />
      <Routes>
        <Route path="/scenes" element={<ScenesPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      {!onScenes && <Footer />}
    </>
  );
}

function App() {
  return (
    <Router>
      <Site />
    </Router>
  );
}

export default App;
