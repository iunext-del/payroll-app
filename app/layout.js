import '../styles/globals.css';
import Navigation from '../components/Navigation.js';

export const metadata = {
  title: '제일환경 급여관리 시스템',
  description: '웹 기반 급여 대장 및 명세서 관리 프로그램',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <div className="app-container">
          <Navigation />
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
