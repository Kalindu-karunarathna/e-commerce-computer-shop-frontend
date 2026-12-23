import { Outlet } from "react-router-dom";
import Header from "./header";

export default function MainLayout() {
  return (
    <div
      id="main-scroll-container"
      className="w-full h-full max-h-full overflow-y-auto"
    >
      <Header />
      <div className="w-full min-h-[calc(100%-100px)] bg-primary">
        <Outlet />
      </div>
    </div>
  );
}
