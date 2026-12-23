import { Outlet } from "react-router-dom";
import Header from "./header";
import Footer from "./Footer";

export default function MainLayout() {
  return (
    <div
      id="main-scroll-container"
      className="w-full h-full max-h-full overflow-y-auto flex flex-col"
    >
      <Header />
      <main className="w-full flex-1 bg-primary">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
