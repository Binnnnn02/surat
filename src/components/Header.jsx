import React from 'react';

export default function Header({ activeView, navigateTo }) {
  const navItems = [
    { id: 'wall', label: 'Dinding Ucapan' },
    { id: 'compose', label: 'Kirim Pesan' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#F3CBD9] bg-[#FFF4F8]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigateTo('wall')}
          className="font-serif text-lg font-medium tracking-tight text-[#3B1628] transition-opacity hover:opacity-80 sm:text-[22px]"
        >
          Catatan untuk Veven<span className="text-[#DB2777]"></span>
        </button>

        <nav aria-label="Navigasi utama" className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center whitespace-nowrap px-2.5 py-2 font-sans text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                  isActive
                    ? 'text-[#3B1628] underline decoration-[#DB2777] decoration-2 underline-offset-4'
                    : 'text-[#7F4E66] hover:text-[#3B1628]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
