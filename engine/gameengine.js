class GameEngine {
  constructor(tickLength) {
    this.logic = new GameLogic(tickLength);

    this.entities = [];

    // Information on the input
    this.click = null;
    this.mouse = null;
    this.wheel = null;
    this.keys = {};
  }

  init(context) {
    if (context) {
      this.context = context;
      this.canvas = context.canvas;
      this.ctx = context.ctx;
    }

    if (!this.canvas) {
      throw new Error("GameEngine.init: missing canvas");
    }
    if (!this.ctx) {
      throw new Error("GameEngine.init: missing ctx");
    }
    this.startInput();
  }

  start() {
    this.loop(performance.now());
  }

  startInput() {
    const getXandY = (e) => ({
      x: e.clientX - this.ctx.canvas.getBoundingClientRect().left,
      y: e.clientY - this.ctx.canvas.getBoundingClientRect().top,
    });

    this.ctx.canvas.addEventListener("mousemove", (e) => {
      this.mouse = getXandY(e);
    });

    this.ctx.canvas.addEventListener("click", (e) => {
      this.click = getXandY(e);
    });

    this.ctx.canvas.addEventListener("wheel", (e) => {
      e.preventDefault(); // Prevent Scrolling
      this.wheel = e;
    });

    this.ctx.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault(); // Prevent Context Menu
      this.rightclick = getXandY(e);
    });

    this.ctx.canvas.addEventListener(
      "keydown",
      (event) => (this.keys[event.key] = true),
    );
    this.ctx.canvas.addEventListener(
      "keyup",
      (event) => (this.keys[event.key] = false),
    );
  }

  addEntity(entity) {
    this.entities.push(entity);
  }

  draw() {
    // clear the canvas each frame
    //clearDebugOverlay();
    this.canvas.clearCanvas();

    // Draw latest things first
    for (let i = this.entities.length - 1; i >= 0; i--) {
      this.entities[i].draw(this.canvas, this);
    }

    if (this.levelManager) {
      this.levelManager.draw();
    }

    this.canvas.updateCanvas();
    //clearDebugOverlay();
    // drawDebugText(10, 20, "Debug Info: Segment X1", [255, 255, 255]);
  }

  update() {
    let entitiesCount = this.entities.length;

    for (let i = 0; i < entitiesCount; i++) {
      let entity = this.entities[i];

      if (!entity.removeFromWorld) {
        entity.update(this.clockTick);
      }
    }

    for (let i = this.entities.length - 1; i >= 0; --i) {
      if (this.entities[i].removeFromWorld) {
        this.entities.splice(i, 1);
      }
    }
  }

  loadLevel(levelData) {
    const dataObjects = this.setupLevelData(levelData);
    this.entities = [];

    const textureManager = this.context.assets.textureManager;
    const flatManager = this.context.assets.flatManager;
    const spriteManager = this.context.assets.spriteManager;

    if (!textureManager || !flatManager || !spriteManager) {
      throw new Error(
        "GameEngine.loadLevel: missing texture/flat/sprite manager",
      );
    }

    this.levelManager = new LevelManager(
      levelData,
      dataObjects,
      textureManager,
      flatManager,
      spriteManager,
    );
    this.collisionDetector = new CollisionDetection(
      dataObjects.linedefObjects,
      (x, y) => this.levelManager.pointInSubsector(x, y),
    );

    // this.entities = [];
    // if (!this.levelManager && textureManager && flatManager) {
    //   this.levelManager = new LevelManager(
    //     levelData,
    //     dataObjects,
    //     textureManager,
    //     flatManager,
    //   );
    // } else {
    //   //this.levelManager.reset(levelData, dataObjects);

    //   // create new instance for now....
    //   this.levelManager = new LevelManager(
    //     levelData,
    //     dataObjects,
    //     textureManager,
    //     flatManager,
    //   );
    // }

    // this.levelManager.loadThings();
  }

  initializePlayer(levels, scaleX, scaleY, minX, minY) {
    const location = levels.things[0];
    const x = location.xPosition;
    const y = location.yPosition;
    const initialSubsector = this.levelManager.pointInSubsector(x, y);
    const initialFloorHeight = initialSubsector.sector.floorHeight;
    const heightAboveFloor = 41;

    const player = new Player(
      location,
      { minX: minX, minY: minY },
      { scaleX: scaleX, scaleY: scaleY },
      90,
      initialFloorHeight + heightAboveFloor,
      this.keys,
      this.collisionDetector,
      (x, y) => this.levelManager.pointInSubsector(x, y),
    );
    this.addEntity(player);
    this.player = player;
  }

  setupLevelData(levels) {
    const sectorObjects = buildSectors(levels.sectors);
    const sidedefObjects = buildSidedefs(levels.sidedefs, sectorObjects);
    const linedefObjects = buildLinedefs(
      levels.linedefs,
      levels.vertices,
      sidedefObjects,
    );
    const segObjects = buildSegs(levels.segs, levels.vertices, linedefObjects);

    return {
      sectorObjects,
      sidedefObjects,
      linedefObjects,
      segObjects,
    };
  }

  loop() {
    this.clockTick = this.logic.tick();
    // logic is updated first, then draw
    this.update();
    this.draw();
    this.stopMain = requestAnimationFrame(this.loop.bind(this));
  }
}
