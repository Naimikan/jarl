import Link from 'next/link';
import type { Metadata } from 'next';

// Next adds `noindex` to this page on its own.
export const metadata: Metadata = { title: 'Page not found' };

const NotFound = () => {
  return (
    <main
      id="content"
      style={{
        padding: '4rem',
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link href="/" style={{ textDecoration: 'underline' }}>
        Go home
      </Link>
    </main>
  );
};

export default NotFound;
