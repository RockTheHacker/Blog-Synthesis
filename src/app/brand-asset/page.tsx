import Image from 'next/image';
import brandLogo from '@/image/GenMantra Corp.png';

export default function BrandAssetPage() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: 'white', padding: '1rem' }}>
      <Image
        src={brandLogo}
        alt="GenMantra Corp Logo"
        priority
        style={{
            maxWidth: '100%',
            height: 'auto',
        }}
      />
    </div>
  );
}
