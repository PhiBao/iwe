import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Landing from './routes/Landing';

const Circle = lazy(() => import('./routes/Circle'));
const Demo = lazy(() => import('./routes/Demo'));
const MemberView = lazy(() => import('./routes/MemberView'));
const Members = lazy(() => import('./routes/Members'));
const NewCircle = lazy(() => import('./routes/NewCircle'));
const NotFound = lazy(() => import('./routes/NotFound'));
const Statement = lazy(() => import('./routes/Statement'));
const Tray = lazy(() => import('./routes/Tray'));
const Verify = lazy(() => import('./routes/Verify'));

function Loading() {
  return (
    <main className="shell page">
      <p className="empty-note mono">Turning the page…</p>
    </main>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/demo" element={<Demo />} />
        <Route path="/new" element={<NewCircle />} />
        <Route path="/c/:id" element={<Circle />} />
        <Route path="/c/:id/tray" element={<Tray />} />
        <Route path="/c/:id/members" element={<Members />} />
        <Route path="/c/:id/verify" element={<Verify />} />
        <Route path="/c/:id/statement" element={<Statement />} />
        <Route path="/v/:id" element={<Verify />} />
        <Route path="/m/:token" element={<MemberView />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
