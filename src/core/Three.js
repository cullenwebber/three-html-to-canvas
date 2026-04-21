import * as THREE from "three";
import Lenis from "lenis";
import WebGLContext from "./WebGLContext";
import Scene from "../scenes/Scene";

class Three {
	constructor(container, options = {}) {
		this.container = container;
		this.options = options;
		this.context = null;
		this.clock = new THREE.Clock();
		this.lenis = null;
		this.isRunning = false;
	}

	run() {
		this.context = new WebGLContext(this.container);
		this.context.init();
		this.scene = new Scene(this.context, this.options);
		this.#setupLenis();

		this.isRunning = true;
		this.animationFrameId = requestAnimationFrame((t) => this.#animate(t));
		this.#addResizeListener();
	}

	#setupLenis() {
		this.lenis = new Lenis({
			infinite: true,
			smoothWheel: true,
			syncTouch: true,
			lerp: 0.08,
			wrapper: this.container, // Scroll within the container if needed, or window if that's the intention
		});
	}

	#animate(time) {
		if (!this.isRunning) return;

		const delta = this.clock.getDelta();
		const elapsed = this.clock.elapsedTime;

		this.lenis?.raf(time);
		const progress = this.#getLoopProgress();

		if (this.options.onAnimate) {
			this.options.onAnimate(this.scene, delta, elapsed, progress);
		} else {
			// Default animation if none provided
			this.scene.camera.lookAt(this.scene.lookTarget);
		}

		this.#render();
		this.animationFrameId = requestAnimationFrame((t) => this.#animate(t));
	}

	#getLoopProgress() {
		if (!this.lenis) return 0;
		const limit = this.lenis.limit;
		if (!limit) return 0;
		const raw = (this.lenis.scroll % limit) / limit;
		return raw < 0 ? raw + 1 : raw;
	}

	#render() {
		this.context.renderer &&
			this.context.renderer.render(this.scene.scene, this.scene.camera);
	}

	#addResizeListener() {
		this.resizeHandler = () => this.#onResize();
		window.addEventListener("resize", this.resizeHandler);
	}

	#onResize() {
		const { width, height } = this.context.getDimensions();
		this.context.onResize(width, height);
		this.scene.onResize(width, height);
		this.lenis?.resize();
	}

	dispose() {
		this.isRunning = false;
		cancelAnimationFrame(this.animationFrameId);
		window.removeEventListener("resize", this.resizeHandler);
		if (this.lenis) {
			this.lenis.destroy();
		}
		if (this.scene) {
			this.scene.dispose();
		}
		if (this.context) {
			this.context.dispose();
		}
	}
}

export default Three;
