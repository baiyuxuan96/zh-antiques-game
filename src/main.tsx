import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { LangProvider } from './i18n';
import { Layout } from './pages/Layout';
import { Home } from './pages/Home';
import { PlayDaily } from './pages/Play';
import { Practice, PracticePlay } from './pages/Practice';
import { Explore, ObjectPage } from './pages/Explore';
import { Archive } from './pages/Archive';
import { About } from './pages/About';
import { NotFound } from './pages/NotFound';
import { ErrorPage } from './pages/ErrorPage';
import './styles/app.css';

// Hash routing keeps the site deployable on any static host (no server rewrites needed).
const router = createHashRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/play/daily', element: <PlayDaily mode="daily" /> },
      { path: '/play/daily/:date', element: <PlayDaily mode="daily" /> },
      { path: '/play/short', element: <PlayDaily mode="short" /> },
      { path: '/play/short/:date', element: <PlayDaily mode="short" /> },
      { path: '/practice', element: <Practice /> },
      { path: '/practice/play', element: <PracticePlay /> },
      { path: '/explore', element: <Explore /> },
      { path: '/explore/:periodId', element: <Explore /> },
      { path: '/object/:id', element: <ObjectPage /> },
      { path: '/archive', element: <Archive /> },
      { path: '/about', element: <About /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <RouterProvider router={router} />
    </LangProvider>
  </StrictMode>,
);
