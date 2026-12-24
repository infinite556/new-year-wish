import "./globals.css";
import "./tree-theme.css";
import Snowfall from "./__components/Snowfall";
import { AuthProvider } from "./__components/auth/AuthProvider";

export const metadata = {
  title: "New Year Message Tree",
  description: "Share heartfelt New Year messages with the people you love.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Snowfall />
        <AuthProvider>
          <div className="relative z-10 min-h-screen">{children}</div>
        </AuthProvider>
        <footer className="site-credit">Developed by Andrew</footer>
      </body>
    </html>
  );
}
