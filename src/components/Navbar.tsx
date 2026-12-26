import { cn } from '@/lib/utils';
import { Link, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Single' },
  { to: '/batch', label: 'Batch' },
];

export function Navbar() {
  return (
    <header className='material border-hairline sticky top-0 z-40 border-b'>
      <nav
        aria-label='Main'
        className='mx-auto flex h-13 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6'
      >
        <Link
          to='/'
          className='flex items-center gap-2 rounded-lg transition-opacity hover:opacity-80'
          aria-label='ZipPix home'
        >
          <img src='/icon.svg' alt='' className='size-8' />
          <span className='font-display text-[20px] font-semibold'>ZipPix</span>
        </Link>

        <div className='bg-secondary flex rounded-full p-0.5'>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                cn(
                  'focus-visible:ring-ring rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 outline-none focus-visible:ring-2',
                  isActive
                    ? 'bg-raised text-foreground shadow-sm'
                    : 'text-foreground/70 hover:text-foreground',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
