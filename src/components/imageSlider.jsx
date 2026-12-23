import { useState } from "react";

export default function ImageSlider({ images = [], altPrefix = "Product" }) {
  const safeImages =
    Array.isArray(images) && images.length > 0 ? images : ["/default.jpg"];
  const [activeIndex, setActiveIndex] = useState(0);
  const clampedIndex = activeIndex < safeImages.length ? activeIndex : 0;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Main active image */}
      <div className="w-full flex justify-center mb-4">
        <img
          src={safeImages[clampedIndex]}
          className="w-full max-w-md max-h-96 object-contain rounded-xl shadow-md transition-all duration-300"
          alt={`${altPrefix} image ${clampedIndex + 1}`}
        />
      </div>

      {/* Thumbnails */}
      {safeImages.length > 1 && (
        <div className="flex gap-3 overflow-x-auto max-w-full pb-1 justify-start sm:justify-center">
          {safeImages.map((image, index) => (
            <button
              key={index}
              type="button"
              aria-label={`View image ${index + 1}`}
              aria-pressed={index === clampedIndex}
              className={`shrink-0 rounded-lg overflow-hidden transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 ${
                index === clampedIndex
                  ? "ring-2 ring-purple-600"
                  : "hover:ring-2 hover:ring-gray-300"
              }`}
              onClick={() => setActiveIndex(index)}
            >
              <img
                src={image}
                className={`object-cover transition-transform duration-200 ${
                  index === clampedIndex ? "w-20 h-20 sm:w-24 sm:h-24" : "w-16 h-16 sm:w-20 sm:h-20"
                }`}
                alt={`${altPrefix} thumbnail ${index + 1}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
