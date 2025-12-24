import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ChatWidget } from '@/components/chatbot/ChatWidget';

// Props for HomePage component
interface HomePageProps {
  token: string | null;
  storeName?: string;
}

/**
 * HomePage component
 */
const HomePage: React.FC<HomePageProps> = ({ token, storeName }) => {
  if (!token) {
    return (
      <div className="max-w-[1200px] mx-auto p-6 bg-background min-h-[100vh]">
        <div className="text-center p-20 bg-muted rounded-xl border border-dashed">
          <h3 className="text-lg font-semibold mb-2">Authentication Required</h3>
          <p className="text-muted-foreground">Please authenticate to use app actions.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-[1200px] mx-auto p-6 bg-background min-h-[100vh]">
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <CheckCircle2 className="mx-auto text-green-600" size={56} />
            <h2 className="mt-4 text-2xl font-semibold tracking-tight">Tebrikler!</h2>
            <p className="mt-2 text-muted-foreground">
              <span className="font-medium">{storeName}</span> mağazasına başarıyla bağlandınız.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Sağ alt köşedeki chatbot butonuna tıklayarak AI asistanımızdan yardım alabilirsiniz.
            </p>
          </div>
        </div>
      </div>
      <ChatWidget />
    </>
  );
};

export default HomePage;
