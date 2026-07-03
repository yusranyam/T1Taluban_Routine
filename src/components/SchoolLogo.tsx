import React from 'react';

interface SchoolLogoProps {
  className?: string;
  size?: number;
}

export default function SchoolLogo({ className = '', size = 120 }: SchoolLogoProps) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <img
        src="https://img2.pic.in.th/37605_0.jpg"
        alt="ตราโรงเรียนเทศบาล ๑ บ้านตะลุบัน"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="object-contain rounded-full bg-white p-1 shadow-sm border border-slate-100 select-none"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
