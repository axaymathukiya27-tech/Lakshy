import { useState, useEffect } from 'react';
import './BackgroundImages.css';

const SCENE_IMAGES = {
    0: '/src/assets/ldce/ldce1.jpg',
    1: '/src/assets/ldce/ldce1.jpg',
    2: '/src/assets/ldce/ldce2.jpg',
    3: '/src/assets/ldce/ldce2.jpg',
    4: '/src/assets/ldce/ldce3.jpg',
    5: '/src/assets/ldce/ldce3.jpg',
    6: '/src/assets/ldce/ldce3.jpg',
};

export default function BackgroundImages({ activeScene }) {
    const [currentImage, setCurrentImage] = useState(SCENE_IMAGES[activeScene]);
    const [prevImage, setPrevImage] = useState(null);
    const [isChanging, setIsChanging] = useState(false);

    useEffect(() => {
        if (SCENE_IMAGES[activeScene] !== currentImage) {
            setPrevImage(currentImage);
            setCurrentImage(SCENE_IMAGES[activeScene]);
            setIsChanging(true);

            const timer = setTimeout(() => setIsChanging(false), 1000);
            return () => clearTimeout(timer);
        }
    }, [activeScene, currentImage]);

    return (
        <div className="fixed inset-0 z-0 overflow-hidden bg-black">
            {prevImage && (
                <div
                    className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
                    style={{
                        backgroundImage: `url(${prevImage})`,
                        opacity: isChanging ? 1 : 0
                    }}
                />
            )}

            <div
                className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
                style={{
                    backgroundImage: `url(${currentImage})`,
                    opacity: isChanging ? 0 : 1
                }}
            />

            <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,black_100%)] opacity-40" />
        </div>
    );
}

