"use client";

import { useEffect, useState } from "react";
import "../../styles/components/our-story.css";
import "../../styles/components/mini-cards.css";
import { allImages } from "../../lib/constants";
import { getImagePath } from "../../lib/utils";

export default function Compare() {
  const [prefetchedImages, setPrefetchedImages] = useState<string[]>([]);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Initialize shuffled images and prefetch queue
  useEffect(() => {
    // Create shuffled array for better randomness
    const shuffled = [...allImages].sort(() => Math.random() - 0.5);
    setShuffledImages(shuffled);

    // Also preload the current display images so first hover is instant
    const currentDisplayImages = [
      "E14001334", // leyton+wanstead
      "E14001086", // bethnal_green+stepney
      "E14001310", // kensington+bayswater
    ];

    // Prefetch first 3 shuffled images + current display images
    const initialPrefetch = shuffled.slice(0, 3);
    setPrefetchedImages(initialPrefetch);
    setCurrentImageIndex(3); // Next index to use from shuffled array

    // Actually preload the shuffled images
    initialPrefetch.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, "lq");
    });

    // Also preload current display images for instant first hover
    currentDisplayImages.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, "lq");
    });
  }, []);

  const handleMiniHover = (e: React.MouseEvent) => {
    // Don't do anything if no prefetched images available yet
    if (prefetchedImages.length === 0) return;

    const img = e.currentTarget.querySelector("img") as HTMLImageElement;

    if (img) {
      // Use the first prefetched image (guaranteed to be loaded)
      const nextImage = prefetchedImages[0];
      img.src = getImagePath(nextImage, "lq");

      // Remove used image from prefetch queue
      const remainingPrefetched = prefetchedImages.slice(1);

      // Add new image to prefetch queue (loop back to start if we've used all)
      let nextIndex = currentImageIndex;
      if (nextIndex >= shuffledImages.length) {
        // We've used all images, loop back to the beginning
        nextIndex = 0;
      }

      const newImageToPrefetch = shuffledImages[nextIndex];

      // Preload the new image
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(newImageToPrefetch, "lq");

      // Update state
      setPrefetchedImages([...remainingPrefetched, newImageToPrefetch]);
      setCurrentImageIndex(nextIndex + 1);
    }
  };

  return (
    <div className="page-wrapper is-fade-in">
      <section>
        <div className="container is-gap-60">
          <div className="our-story-flex">
            <div className="flex-v-16">
              <div className="minis compare-minis">
                <div className="compare-badge">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12.0002 16.25V20.25M12.0002 16.25H6.03648C5.38663 16.25 4.7773 15.9343 4.40254 15.4034L2.81431 13.1534C2.32622 12.4619 2.32622 11.5381 2.81431 10.8466L4.40254 8.59663C4.7773 8.06573 5.38663 7.75 6.03648 7.75H11.0002C11.5525 7.75 12.0002 8.19772 12.0002 8.75V16.25ZM13.0002 3.75H17.9639C18.6137 3.75 19.223 4.06573 19.5978 4.59663L21.186 6.84663C21.6741 7.53809 21.6741 8.46191 21.186 9.15337L19.5978 11.4034C19.223 11.9343 18.6137 12.25 17.9639 12.25H13.0002C12.4479 12.25 12.0002 11.8023 12.0002 11.25V4.75C12.0002 4.19772 12.4479 3.75 13.0002 3.75Z" stroke="#F1FCF8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div
                  className="mini-wrapper compare-mini-left"
                  onMouseEnter={handleMiniHover}
                >
                  <img src={getImagePath("E14001334", "lq")} alt="Mini Card Left" />
                </div>
                <div
                  className="mini-wrapper compare-mini-right"
                  onMouseEnter={handleMiniHover}
                >
                  <img
                    src={getImagePath("E14001086", "lq")}
                    alt="Mini Card Right"
                  />
                </div>
              </div>
              <div className="flex-v-8">
                <div
                  className="display-large neutral-950"
                >
                  Compare Areas
                </div>
                <div
                  className="body-large neutral-600"
                >
                  See how different places size up against one another
                </div>
              </div>
            </div>
          </div>
          <div className="compare-wrapper">
          </div>
        </div>
      </section>
    </div>
  );
}
