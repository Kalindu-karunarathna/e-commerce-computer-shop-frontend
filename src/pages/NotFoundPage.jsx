import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="w-full min-h-[calc(100vh-100px)] bg-primary flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center space-y-4">
        <p className="text-6xl font-bold text-accent">404</p>
        <h1 className="text-2xl font-bold text-gray-900">Page Not Found</h1>
        <p className="text-sm text-gray-600">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-block bg-purple-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
