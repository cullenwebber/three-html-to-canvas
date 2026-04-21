import React, { useEffect, useRef, useId } from "react";
import Three from "../core/Three";

/**
 * ThreeHtmlCanvas React Component
 *
 * Props:
 * - modelUrl: URL to the GLB model
 * - cameraFov: Perspective camera field of view
 * - restPosition: THREE.Vector3 for camera rest position
 * - lookTarget: THREE.Vector3 for camera look target
 * - backgroundColor: Scene background color (hex)
 * - onAnimate: Callback function(scene, delta, elapsed, progress) for custom animation
 * - className: CSS classes for the main container
 * - scrollHeight: Total scroll height for the animation (e.g., "500vh")
 */
const ThreeHtmlCanvas = ({
    modelUrl,
    cameraFov,
    restPosition,
    lookTarget,
    backgroundColor,
    onAnimate,
    className = "w-full",
    scrollHeight = "500vh",
    children
}) => {
    const canvasContainerRef = useRef(null);
    const threeRef = useRef(null);
    const contentRef = useRef(null);

    useEffect(() => {
        if (!canvasContainerRef.current || !contentRef.current) return;

        const three = new Three(canvasContainerRef.current, {
            modelUrl,
            cameraFov,
            restPosition,
            lookTarget,
            backgroundColor,
            onAnimate,
            htmlElement: contentRef.current
        });

        three.run();
        threeRef.current = three;

        return () => {
            if (threeRef.current) {
                threeRef.current.dispose();
            }
        };
    }, [modelUrl, cameraFov, restPosition, lookTarget, backgroundColor]);

    useEffect(() => {
        if (threeRef.current) {
            threeRef.current.options.onAnimate = onAnimate;
        }
    }, [onAnimate]);

    return (
        <div className={className} style={{ position: "relative", height: scrollHeight }}>
            <div
                ref={canvasContainerRef}
                style={{
                    position: "sticky",
                    top: 0,
                    height: "100vh",
                    width: "100%",
                    overflow: "hidden"
                }}
            >
                {/* Offscreen DOM source for projection */}
                <div
                    aria-hidden="true"
                    style={{
                        position: "fixed",
                        top: 0,
                        left: "-200vw",
                        width: "100vw",
                        height: "100vh",
                        pointerEvents: "none",
                        zIndex: -1,
                    }}
                >
                    <div
                        ref={contentRef}
                        className="flex flex-col justify-center items-center h-full relative px-4"
                    >
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ThreeHtmlCanvas;
