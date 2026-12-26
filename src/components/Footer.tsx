import { Waves } from '@/components/illustrations/Waves';
import { MotionToggle } from '@/components/MotionToggle';
import { Link } from 'react-router-dom';

const LINK = 'transition-colors hover:text-white hover:underline underline-offset-4';

export function Footer() {
  return (
    <footer className='mt-auto'>
      <Waves className='h-12 sm:h-16' />
      <div className='bg-deep text-[#cfe9f0]'>
        <div className='mx-auto flex max-w-6xl flex-col gap-4 px-4 pt-4 pb-8 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-6'>
          <p>© {new Date().getFullYear()} ZipPix. Your images never leave your device.</p>
          <div className='flex flex-wrap items-center gap-x-5 gap-y-2'>
            <nav aria-label='Footer' className='flex flex-wrap items-center gap-x-5 gap-y-2'>
              <Link to='/privacy' className={LINK}>
                Privacy Policy
              </Link>
              <Link to='/terms' className={LINK}>
                Terms of Service
              </Link>
              <a
                href='https://github.com/IfanRamza/ZipPix'
                target='_blank'
                rel='noopener noreferrer'
                className={LINK}
              >
                GitHub
              </a>
            </nav>
            <MotionToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
