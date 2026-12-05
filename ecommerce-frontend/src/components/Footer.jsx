import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import './footer.css';

const FOOTER_LINKS = [
  {
    title: 'Explore',
    links: [
      { label: 'All Products', to: '/shop' },
      { label: 'Browse Products', to: '/shop' },
    ],
  },
  {
    title: 'Your Account',
    links: [
      { label: 'Sign In', to: '/login' },
      { label: 'Create Account', to: '/register' },
      { label: 'Order History', to: '/orders' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="nc-footer">
      <div className="nc-footer-inner">
        <div className="nc-footer-brand">
          <Link to="/" className="nc-footer-logo">
            <Sparkles className="w-5 h-5 text-accent" />
            <span>NeuroCart</span>
          </Link>
          <p className="nc-footer-tagline">
            AI-powered shopping experience. Discover products curated just for you.
          </p>
        </div>

        {FOOTER_LINKS.map((group) => (
          <div key={group.title} className="nc-footer-col">
            <h4 className="nc-footer-col-title">{group.title}</h4>
            <ul className="nc-footer-col-links">
              {group.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="nc-footer-bottom">
        <div className="nc-footer-bottom-inner">
          <p className="nc-footer-copyright">
            © {new Date().getFullYear()} NeuroCart. All rights reserved.
          </p>
          <Link className="nc-footer-home-link" to="/">Back to top</Link>
        </div>
      </div>
    </footer>
  );
}