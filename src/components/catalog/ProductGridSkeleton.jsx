export default function ProductGridSkeleton({ count = 12 }) {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl shadow-md overflow-hidden flex flex-col animate-pulse"
        >
          <div className="w-full aspect-square bg-gray-200" />
          <div className="p-3 sm:p-4 flex flex-col gap-2.5 flex-1">
            <div className="h-3 w-1/2 bg-gray-200 rounded" />
            <div className="h-4 w-full bg-gray-200 rounded" />
            <div className="h-4 w-3/4 bg-gray-200 rounded" />
            <div className="mt-auto pt-2 space-y-2">
              <div className="h-5 w-2/3 bg-gray-200 rounded mx-auto" />
              <div className="h-9 w-full bg-gray-200 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
