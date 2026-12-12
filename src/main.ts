import { Application, Assets, Container } from "pixi.js";
import "./style.css";
import { THEME } from "./theme";
import { Difficulty } from "./types";
import { GameScene } from "./ui/gameScene";
import { DESIGN_HEIGHT, DESIGN_WIDTH, StartScene } from "./ui/startScene";

async function bootstrap(): Promise<void> {
  const rootEl = document.getElementById("app");
  if (!rootEl) return;

  const app = new Application();
  await app.init({
    background: THEME.bgApp,
    resizeTo: window,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
  });

  await Assets.load([
    { alias: "undo", src: "./undo.png" },
    { alias: "erase", src: "./erase.png" },
    { alias: "notes", src: "./notes.png" },
    { alias: "hint", src: "./hint.png" },
  ]);

  rootEl.appendChild(app.canvas);

  // Responsive stage container scaled cleanly to fit any viewport (mobile, tablet, desktop)
  const viewportContainer = new Container();
  app.stage.addChild(viewportContainer);

  let currentScene: StartScene | GameScene | null = null;

  const layoutViewport = () => {
    const w = app.screen.width;
    const h = app.screen.height;
    const scale = Math.min(w / DESIGN_WIDTH, h / DESIGN_HEIGHT);
    viewportContainer.scale.set(scale);
    viewportContainer.position.set((w - DESIGN_WIDTH * scale) / 2, (h - DESIGN_HEIGHT * scale) / 2);
  };

  app.renderer.on("resize", layoutViewport);

  const resizeObserver = new ResizeObserver(() => {
    app.resize();
    layoutViewport();
  });
  resizeObserver.observe(rootEl);

  const setScene = (scene: StartScene | GameScene) => {
    if (currentScene) {
      viewportContainer.removeChild(currentScene);
      currentScene.destroy({ children: true });
    }
    currentScene = scene;
    viewportContainer.addChild(scene);
    layoutViewport();
  };

  const showStartMenu = () => {
    setScene(new StartScene((difficulty: Difficulty) => startGame(difficulty)));
  };

  const startGame = (difficulty: Difficulty) => {
    setScene(new GameScene(difficulty, () => showStartMenu()));
  };

  app.ticker.add((ticker) => {
    if (currentScene instanceof GameScene) {
      currentScene.update(ticker.deltaMS / 1000);
    }
  });

  showStartMenu();
}

void bootstrap();
