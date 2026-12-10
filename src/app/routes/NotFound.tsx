import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="shell notfound">
      <p className="micro">404</p>
      <h1 className="serif page-title">This page is not in the book.</h1>
      <Link className="text-link" to="/">
        Go home
      </Link>
    </main>
  );
}
