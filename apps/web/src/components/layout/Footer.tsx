import React from 'react';

export function Footer() {
  return (
    <footer className="w-full bg-[#0C0D10] border-t border-[#262934] mt-20 text-[#8E95A5] text-xs py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Col 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-[#FAFAF9] tracking-tight">CAMPUSMART</span>
          </div>
          <p className="text-[#8E95A5] text-xs leading-relaxed">
            Peer-to-peer campus marketplace for verified college students, faculty, and alumni.
          </p>
        </div>

        {/* Col 2 */}
        <div className="space-y-2">
          <h4 className="font-display font-semibold text-[#FAFAF9] uppercase tracking-wider text-[11px]">Transaction Modes</h4>
          <ul className="space-y-1.5 text-[11px] text-[#8E95A5]">
            <li>Direct Purchase & Sale</li>
            <li>Semester Equipment Rentals</li>
            <li>Short-term Peer Borrowing</li>
            <li>Textbook & Device Exchange</li>
            <li>Free Senior Giveaways</li>
          </ul>
        </div>

        {/* Col 3 */}
        <div className="space-y-2">
          <h4 className="font-display font-semibold text-[#FAFAF9] uppercase tracking-wider text-[11px]">Campus Safety</h4>
          <ul className="space-y-1.5 text-[11px] text-[#8E95A5]">
            <li>University Email Verification</li>
            <li>On-Campus Safe Meeting Points</li>
            <li>Student Moderation & AI Scam Checks</li>
          </ul>
        </div>

        {/* Col 4 */}
        <div className="space-y-2">
          <h4 className="font-display font-semibold text-[#FAFAF9] uppercase tracking-wider text-[11px]">Colleges Covered</h4>
          <p className="text-[#525866] text-[11px] leading-relaxed">
            COEP Tech, VIIT, VJTI, IIT Bombay, BITS Pilani, MIT Pune, and universities across India.
          </p>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-[#262934] flex flex-col sm:flex-row items-center justify-between gap-4 text-[#525866] text-[11px]">
        <span>© 2026 CampusMart. Built for verified university students.</span>
        <div className="flex items-center gap-4">
          <span>Verified .edu / .ac.in Access</span>
          <span>•</span>
          <span>On-Campus Handoffs Only</span>
        </div>
      </div>
    </footer>
  );
}
