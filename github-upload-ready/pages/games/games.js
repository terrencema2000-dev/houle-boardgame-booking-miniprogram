Page({
  data: {
    largeGames: [
      {
        name: "阿瓦隆",
        players: "5-10人",
        type: "身份推理",
        emoji: "🏰",
        theme: "game-castle",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/avalon.png",
        desc: "适合喜欢发言、推理和阵营博弈的同学。"
      },
      {
        name: "狼人杀",
        players: "8-15人",
        type: "身份推理",
        emoji: "🌕",
        theme: "game-moon",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/werewolf.png",
        desc: "人数越多越热闹，适合想要气氛拉满的大桌局。"
      },
      {
        name: "三国杀",
        players: "4-10人",
        type: "卡牌对抗",
        emoji: "⚔️",
        theme: "game-sword",
        desc: "经典卡牌游戏，适合熟人局和轻策略对抗。"
      },
      {
        name: "重启人生",
        players: "4-8人",
        type: "剧情体验",
        emoji: "🔄",
        theme: "game-life",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/other.png",
        desc: "偏轻松聊天和故事体验，适合慢慢玩。"
      }
    ],
    smallGames: [
      {
        name: "UNO",
        players: "2-10人",
        type: "轻量卡牌",
        emoji: "🃏",
        theme: "game-uno",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/uno.png",
        desc: "规则简单，上手很快，适合暖场和随时加入。"
      },
      {
        name: "麻将",
        players: "4人",
        type: "经典桌游",
        emoji: "🀄",
        theme: "game-mahjong",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/mahjong.png",
        desc: "适合固定四人小桌，节奏稳定。"
      },
      {
        name: "掼蛋",
        players: "4人",
        type: "扑克搭档",
        emoji: "♠️",
        theme: "game-spade",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/guandan.png",
        desc: "两两组队，适合喜欢配合和记牌的同学。"
      },
      {
        name: "谁是卧底",
        players: "4-8人",
        type: "词语推理",
        emoji: "❓",
        theme: "game-question",
        image: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/games/other.png",
        desc: "轻松好笑，适合不想学复杂规则的朋友。"
      }
    ]
  },

  onLoad() {
    this.loadGameImages()
  },

  loadGameImages() {
    const allGames = this.data.largeGames.concat(this.data.smallGames)
    const fileList = []

    allGames.forEach(item => {
      if (item.image) {
        fileList.push(item.image)
      }
    })

    if (fileList.length === 0) {
      return
    }

    wx.cloud.getTempFileURL({
      fileList: fileList
    }).then(res => {
      const urlMap = {}
      const failedFiles = res.fileList.filter(item => {
        return item.status !== 0 || !item.tempFileURL
      })

      console.log("游戏云图片临时链接结果", res.fileList)

      if (failedFiles.length > 0) {
        const message = failedFiles.map(item => {
          return item.fileID + "\nstatus: " + item.status + "\nerrMsg: " + (item.errMsg || "无")
        }).join("\n\n")

        wx.showModal({
          title: "游戏图片加载失败",
          content: message,
          showCancel: false
        })
      }

      res.fileList.forEach(item => {
        urlMap[item.fileID] = item.tempFileURL
      })

      const largeGames = this.data.largeGames.map(item => {
        return {
          name: item.name,
          players: item.players,
          type: item.type,
          emoji: item.emoji,
          theme: item.theme,
          image: item.image,
          imageUrl: item.image ? urlMap[item.image] : "",
          desc: item.desc
        }
      })

      const smallGames = this.data.smallGames.map(item => {
        return {
          name: item.name,
          players: item.players,
          type: item.type,
          emoji: item.emoji,
          theme: item.theme,
          image: item.image,
          imageUrl: item.image ? urlMap[item.image] : "",
          desc: item.desc
        }
      })

      this.setData({
        largeGames: largeGames,
        smallGames: smallGames
      })
    }).catch(err => {
      console.error("获取游戏云图片失败", err)

      wx.showModal({
        title: "游戏图片加载失败",
        content: err.errMsg || "获取临时链接失败",
        showCancel: false
      })
    })
  }
})
