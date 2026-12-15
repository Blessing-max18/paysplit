'use client';

import Image from 'next/image';
import Link from 'next/link';

export function LandingPage() {
  return (
    <div
      className="min-h-screen relative overflow-hidden"
      style={{
        background: 'linear-gradient(90deg, rgb(0, 0, 0) 0%, rgb(18, 18, 18) 100%)',
      }}
    >
      {/* Radial gradient overlays matching Figma exactly */}
      <div
        className="absolute inset-0 opacity-[0.31]"
        style={{
          background: 'radial-gradient(ellipse at 13% 115%, rgba(51,167,245,1) 0%, rgba(51,167,245,0) 70%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.23]"
        style={{
          background: 'radial-gradient(ellipse at 67% 112%, rgba(51,167,245,1) 0%, rgba(51,167,245,0.75) 45%, rgba(51,167,245,0) 100%)',
        }}
      />

      {/* Top bar — centered brand */}
      <nav className="relative z-10 flex items-center justify-between px-[50px] py-[21px]">
        {/* Left nav links */}
        <div className="hidden md:flex items-center gap-6">
          <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">About PaySplit</a>
          <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">Blog</a>
          <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">Contact</a>
        </div>

        {/* Center brand */}
        <div className="flex gap-[9px] items-center justify-center">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={30} height={30} />
          <span className="text-white font-medium text-base">Paysplit</span>
        </div>

        {/* Right actions */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm text-gray-300 hover:text-white transition-colors flex items-center gap-1"
          >
            Login
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="mt-0.5">
              <path d="M3 5L6 8L9 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link
            href="/signup"
            className="bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors flex items-center gap-1.5"
          >
            Get Started
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </nav>

      {/* Hero section */}
      <div className="relative z-10 px-[56px] pt-[70px]">
        {/* Hero text */}
        <h1 className="font-display text-[70px] leading-[61px] font-normal text-white max-w-[493px] tracking-tight">
          We automate salary partitions that ignite financial clarity.
        </h1>

        {/* App store badges */}
        <div className="flex gap-2 mt-[33px]">
          <a href="#" className="flex gap-1.5 items-center bg-[#121212] rounded-[20px] px-5 py-2.5 w-[178px] hover:bg-[#1a1a1a] transition-colors">
            <Image src="/images/apple-icon.svg" alt="Apple" width={28} height={28} />
            <div>
              <p className="text-[11px] text-[#b3b3b3] leading-[1.3]">Download on the</p>
              <p className="text-base text-white font-medium leading-[1.5]">App Store</p>
            </div>
          </a>
          <a href="#" className="flex gap-1.5 items-center bg-[#121212] rounded-[20px] p-2.5 w-[173px] hover:bg-[#1a1a1a] transition-colors">
            <Image src="/images/google-play-icon.svg" alt="Google Play" width={24} height={24} />
            <div>
              <p className="text-[11px] text-[#b3b3b3] leading-[1.3]">Download on the</p>
              <p className="text-base text-white font-medium leading-[1.5]">Google play</p>
            </div>
          </a>
        </div>
      </div>

      {/* MacBook mockup — positioned to the right */}
      <div className="absolute top-[-155px] left-[80px] w-[1597px] h-[1198px] z-[1] pointer-events-none">
        <div className="relative w-full h-full">
          {/* MacBook frame with dashboard screenshot inside */}
          <div className="absolute left-[190px] top-[324px] w-[1009px] h-[613px]">
            <Image
              src="/images/macbook-frame.png"
              alt="MacBook"
              fill
              className="object-cover"
              priority
            />
          </div>
          {/* Dashboard screenshot inside the frame */}
          <div className="absolute left-[534px] top-[336px] w-[651px] h-[560px]">
            <Image
              src="/images/dashboard-preview.png"
              alt="PaySplit Dashboard"
              fill
              className="object-cover"
            />
          </div>
          {/* Platform/base */}
          <div className="absolute left-0 top-[825px] w-[1597px] h-[373px]">
            <Image
              src="/images/macbook-base.png"
              alt=""
              fill
              className="object-cover"
            />
          </div>
        </div>
      </div>

      {/* Blur circle */}
      <div className="absolute bottom-[-416px] left-[calc(50%+260px)] -translate-x-1/2 w-[720px] top-[497px] rounded-[720px] bg-[#121212cc] blur-[97px] z-[1]" />
    </div>
  );
}
