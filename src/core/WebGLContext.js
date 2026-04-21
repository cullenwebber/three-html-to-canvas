import * as THREE from "three";

class WebGLContext {
	constructor(container) {
		this.container = container;
		this.renderer = null;
		this.canvas = null;
		this.pixelRatio = Math.min(window.devicePixelRatio, 2.0);
	}

	async init() {
		this.#createCanvas();
		this.#setUpRenderer();
	}

	#setUpRenderer() {
		this.renderer = new THREE.WebGLRenderer({
			canvas: this.canvas,
			antialias: true,
			alpha: true,
		});

		const { width, height } = this.getDimensions();

		this.renderer.setSize(width, height);
		this.renderer.setPixelRatio(this.pixelRatio);

		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.VSMShadowMap;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
	}

	getDimensions() {
		return {
			width: this.container.clientWidth,
			height: this.container.clientHeight,
		};
	}

	#createCanvas() {
		this.canvas = document.createElement("canvas");
		this.canvas.style.display = "block";
		this.canvas.style.pointerEvents = "none";

		this.container.appendChild(this.canvas);

		return this.canvas;
	}

	onResize(width, height) {
		this.pixelRatio = Math.min(window.devicePixelRatio, 2);
		this.renderer.setSize(width, height);
		this.renderer.setPixelRatio(this.pixelRatio);
	}

	dispose() {
		if (this.renderer) {
			this.renderer.dispose();
		}
		if (this.canvas && this.canvas.parentElement) {
			this.canvas.parentElement.removeChild(this.canvas);
		}
	}
}

export default WebGLContext;
