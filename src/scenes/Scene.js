import * as THREE from "three";
import WebGLContext from "../core/WebGLContext";
import HtmlToCanvas from "../utils/HtmlToCanvas";
import { collectDocumentCss } from "../utils/collectDocumentCss";
import { createProjector } from "../utils/ProjectedMaterial";
import ImportGltf from "../utils/ImportGltf";

export default class Scene {
	constructor(context, options = {}) {
		this.context = context;
		this.modelUrl = options.modelUrl || `${import.meta.env.BASE_URL}model.glb`;
		this.cameraFov = options.cameraFov || 45;
		this.lookTarget = options.lookTarget || new THREE.Vector3(0, -1, -4);
		this.restPosition = options.restPosition || new THREE.Vector3(0, 0, 15);
		this.backgroundColor = options.backgroundColor ?? 0xffffff;
		this.htmlElement = options.htmlElement;

		this.camera = null;
		this.width = 0;
		this.height = 0;
		this.aspectRatio = 0;
		this.scene = null;
		this.projector = null;
		this.htmlToCanvas = null;
		this.projectedMeshes = [];
		this.model = null;

		this.#init();
	}

	#init() {
		this.#setupScene();
		this.#setupCamera();
		this.#addLights();
		this.#addObjects();
	}

	#setupScene() {
		this.scene = new THREE.Scene();
		if (this.backgroundColor !== null) {
			this.scene.background = new THREE.Color(this.backgroundColor);
		}
	}

	#setupCamera() {
		this.#calculateAspectRatio();
		this.camera = new THREE.PerspectiveCamera(
			this.cameraFov,
			this.aspectRatio,
			1,
			100,
		);
		this.camera.position.copy(this.restPosition);
		this.camera.lookAt(this.lookTarget);
	}

	#addLights() {
		const ambient = new THREE.AmbientLight(0xffffff, 1.0);
		this.scene.add(ambient);

		const key = new THREE.DirectionalLight(0xffffff, 2.6);
		key.position.set(5, 8, 6);
		key.castShadow = true;
		key.shadow.mapSize.set(2048, 2048);
		key.shadow.camera.near = 0.5;
		key.shadow.camera.far = 50;
		key.shadow.camera.left = -15;
		key.shadow.camera.right = 15;
		key.shadow.camera.top = 15;
		key.shadow.camera.bottom = -15;

		key.shadow.bias = -0.0001;
		key.shadow.normalBias = 0.02;
		this.scene.add(key);
	}

	#addObjects() {
		this.projectedMeshes = [];
		const standardMaterial = new THREE.MeshStandardMaterial({
			color: 0xffffff,
		});

		const basicMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

		new ImportGltf(this.modelUrl, {
			onLoad: (model) => {
				this.model = model;
				model.traverse((c) => {
					if (!c.isMesh) return;

					if (c.userData.name == "bg") {
						c.material = basicMaterial;
						c.castShadow = false;
						c.receiveShadow = true;
					} else {
						c.material = standardMaterial;
						c.castShadow = true;
						c.receiveShadow = true;
					}

					this.projectedMeshes.push(c);
				});

				this.scene.add(this.model);
				this.#setupProjection();
			},
		});
	}

	#setupProjection() {
		const projectorCamera = new THREE.PerspectiveCamera(
			this.cameraFov,
			this.aspectRatio,
			this.camera.near,
			this.camera.far,
		);
		projectorCamera.position.copy(this.restPosition);
		projectorCamera.lookAt(this.lookTarget);
		projectorCamera.updateMatrixWorld();

		const pageElement = this.htmlElement;
		if (!pageElement) return;

		this.htmlToCanvas = new HtmlToCanvas(pageElement, {
			width: this.width,
			height: this.height,
			pixelRatio: Math.min(window.devicePixelRatio, 2),
		});

		this.projector = createProjector({
			camera: projectorCamera,
			texture: this.htmlToCanvas.texture,
		});

		for (const mesh of this.projectedMeshes) {
			this.projector.applyTo(mesh);
		}
		this.projector.update();

		this.#rasterizePage();
	}

	async #rasterizePage() {
		if (!this.htmlToCanvas) return;
		if (document.fonts && document.fonts.ready) {
			await document.fonts.ready;
		}

		if (!this.htmlToCanvas.extraCss) {
			this.htmlToCanvas.extraCss = await collectDocumentCss();
		}
		await this.htmlToCanvas.update();
	}

	#calculateAspectRatio() {
		const { width, height } = this.context.getDimensions();
		this.width = width;
		this.height = height;
		this.aspectRatio = this.width / this.height;
	}

	updateProjection() {
		if (this.htmlToCanvas) {
			this.htmlToCanvas.update();
		}
	}

	onResize(width, height) {
		this.width = width;
		this.height = height;
		this.aspectRatio = width / height;

		this.camera.aspect = this.aspectRatio;
		this.camera.updateProjectionMatrix();

		if (this.projector) {
			this.projector.camera.aspect = this.aspectRatio;
			this.projector.camera.updateProjectionMatrix();
			this.projector.update();
		}

		if (this.htmlToCanvas) {
			this.htmlToCanvas.resize(width, height);
			this.#rasterizePage();
		}
	}

	dispose() {
		if (this.model) {
			this.model.traverse((c) => {
				if (c.isMesh) {
					c.geometry.dispose();
					if (Array.isArray(c.material)) {
						c.material.forEach((m) => m.dispose());
					} else {
						c.material.dispose();
					}
				}
			});
			this.scene.remove(this.model);
		}
		if (this.htmlToCanvas) {
			this.htmlToCanvas.dispose();
		}
	}
}
