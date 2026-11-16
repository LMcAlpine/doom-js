class SpriteManager {
  constructor(lumpData, patchNames, spriteNames) {
    this.lumpData = lumpData;
    this.patchNames = patchNames;
    this.spriteNames = spriteNames;
    this.firstSpriteLumpIndex = this.getIndex("S_START") + 1;
    this.lastSpriteLumpIndex = this.getIndex("S_END") - 1;
  }

  getSprites(startMarkerName, endMarkerName) {
    const startMarkerIndex = this.getIndex(startMarkerName);
    const endMarkerIndex = this.getIndex(endMarkerName);

    return this.lumpData.slice(startMarkerIndex + 1, endMarkerIndex);
  }

  getIndex(marker) {
    return this.lumpData.findIndex((lump) => lump.name === marker);
  }

  getSpritePatch(relativeSpriteLumpIndex) {
    return this.lumpData[this.firstSpriteLumpIndex + relativeSpriteLumpIndex];
  }

  processSprites() {
    let sprites = this.getSprites("S_START", "S_END");

    const { spriteWidth, spriteOffset, spriteTopOffset } =
      this.calculateOffsets(sprites);

    this.installSprites();

    return {
      spriteWidth,
      spriteOffset,
      spriteTopOffset,
    };
  }

  installSprites() {
    let spriteName;
    let frame;
    let rotation;

    for (let i = 0; i < this.spriteNames.length; i++) {
      // change this
      // needed to reset spriteTemp for each new sprite
      for (let z = 0; z < MAX_FRAMES; z++) {
        spriteTemp[z] = new SpriteFrame();
      }

      maxFrame = -1;
      for (
        let absoluteLumpIndex = this.firstSpriteLumpIndex;
        absoluteLumpIndex <= this.lastSpriteLumpIndex;
        absoluteLumpIndex++
      ) {
        let sprite = this.lumpData[absoluteLumpIndex].name;
        const relativeSpriteLumpIndex =
          absoluteLumpIndex - this.firstSpriteLumpIndex;

        if (sprite.startsWith(this.spriteNames[i])) {
          spriteName = sprite;
          frame = sprite[4].charCodeAt(0) - "A".charCodeAt(0);
          rotation = sprite[5] - "0";

          installSpriteLump(relativeSpriteLumpIndex, frame, rotation, false);

          if (sprite.length > 6) {
            if (sprite[6]) {
              frame = sprite[6].charCodeAt(0) - "A".charCodeAt(0);
              rotation = sprite[7] - "0";

              installSpriteLump(relativeSpriteLumpIndex, frame, rotation, true);
            }
          }
        }
      }
      maxFrame++;

      const temp = Object.assign({}, spriteTemp);
      theSprites.set(
        "SPR_" + this.spriteNames[i],
        new SpriteDef(maxFrame, temp),
      );
    }
  }

  calculateOffsets(sprites) {
    let patch;
    let spriteWidth = [];
    let spriteOffset = [];
    let spriteTopOffset = [];

    for (let i = 0; i < sprites.length; i++) {
      patch = this.patchNames.parsePatchHeader(sprites[i].name);
      spriteWidth[i] = patch.width;
      spriteOffset[i] = patch.leftOffset;
      spriteTopOffset[i] = patch.topOffset;
    }

    return { spriteWidth, spriteOffset, spriteTopOffset };
  }
}
