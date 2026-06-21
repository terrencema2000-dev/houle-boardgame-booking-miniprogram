let db = null
let bookingsDB = null

Page({
  data: {
    isAdmin: false,
    adminPassword: "1234",

    activityId: "2026-06-19-boardgame",
    activityTitle: "后乐寮周五桌游夜",
    activityDate: "2026年6月19日",
    activityTime: "周五 19:00 - 22:00",
    activityPlace: "地下活动室",

    name: "",
    room: "",
    selectedGame: "",
    selectedProbability: "",
    selectedTable: "",
    submitStatus: "",
    isRefreshing: false,
    isSubmitting: false,
    isLoadingImages: false,
    hasShownOnce: false,
    showSeatDetails: false,
    selectorVisible: false,
    selectorTitle: "",
    selectorType: "",
    selectorOptions: [],

    mainBannerFileID: "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/banners/main-banner.png",
    mainBannerUrl: "",
    bannerImages: [
      "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/banners/banner-promo.png",
      "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/banners/banner-signup.png",
      "cloud://cloud1-d5gaejswt9956fafa.636c-cloud1-d5gaejswt9956fafa-1442976014/banners/banner-atmosphere.png"
    ],
    bannerImageUrls: [],

    games: [
      "【大桌】阿瓦隆（5-10人）",
      "【大桌】狼人杀（8-15人）",
      "【大桌】三国杀（4-10人）",
      "【大桌】重启人生（4-8人）",
      "【大桌】剧本杀/推理类（5-8人）",
      "【小桌】UNO（2-10人）",
      "【小桌】麻将（4人）",
      "【小桌】掼蛋（4人）",
      "【小桌】德州扑克（4-8人）",
      "【小桌】谁是卧底（4-8人）",
      "【小桌】小型卡牌游戏（2-6人）",
      "其他"
    ],

    probabilities: [
      "周五必来，不鸽（>80%）",
      "比较想来，有事再说（>60%）",
      "随缘围观，有点兴趣（>30%）"
    ],

    tableNames: ["大会议桌", "小桌1", "小桌2", "小桌3", "小桌4"],
    tablePickerNames: ["大会议桌", "小桌1", "小桌2", "小桌3", "小桌4"],

    tableConfigs: [
      {
        name: "大会议桌",
        capacity: 15,
        desc: "适合阿瓦隆、狼人杀、三国杀、重启人生"
      },
      {
        name: "小桌1",
        capacity: 6,
        desc: "适合UNO、麻将、掼蛋、小型卡牌"
      },
      {
        name: "小桌2",
        capacity: 6,
        desc: "适合UNO、麻将、掼蛋、小型卡牌"
      },
      {
        name: "小桌3",
        capacity: 6,
        desc: "适合UNO、麻将、掼蛋、小型卡牌"
      },
      {
        name: "小桌4",
        capacity: 6,
        desc: "适合UNO、麻将、掼蛋、小型卡牌"
      }
    ],

    tables: [],
    bookings: []
  },

  onLoad() {
    this.initCloudDatabase()
    this.loadCloudImages()
    this.loadBookings()
  },

  onShow() {
    this.initCloudDatabase()

    if (!this.data.hasShownOnce) {
      this.setData({
        hasShownOnce: true
      })
      return
    }

    this.loadBookings()
  },

  initCloudDatabase() {
    if (!db) {
      db = wx.cloud.database()
      bookingsDB = db.collection("bookings")
    }
  },

  requestWithTimeout(requestPromise, timeoutMs, actionName) {
    return new Promise((resolve, reject) => {
      let finished = false

      const timer = setTimeout(() => {
        if (finished) {
          return
        }

        finished = true
        reject({
          errMsg: actionName + " timeout"
        })
      }, timeoutMs)

      requestPromise
        .then(res => {
          if (finished) {
            return
          }

          finished = true
          clearTimeout(timer)
          resolve(res)
        })
        .catch(err => {
          if (finished) {
            console.warn(actionName + " 已超时，后续失败结果已忽略", err)
            return
          }

          finished = true
          clearTimeout(timer)
          reject(err)
        })
    })
  },

  async loadCloudImages() {
    if (this.data.isLoadingImages) {
      return
    }

    this.setData({
      isLoadingImages: true
    })

    const fileList = [
      this.data.mainBannerFileID,
      this.data.bannerImages[0],
      this.data.bannerImages[1],
      this.data.bannerImages[2]
    ]

    try {
      const res = await this.requestWithTimeout(
        wx.cloud.getTempFileURL({
          fileList: fileList
        }),
        8000,
        "获取首页云图片"
      )
      const files = res.fileList
      const failedFiles = files.filter(item => {
        return item.status !== 0 || !item.tempFileURL
      })

      console.log("首页云图片临时链接结果", files)

      if (failedFiles.length > 0) {
        const message = failedFiles.map(item => {
          return item.fileID + "\nstatus: " + item.status + "\nerrMsg: " + (item.errMsg || "无")
        }).join("\n\n")

        console.warn("部分云图片加载失败，页面已继续显示", message)
      }

      this.setData({
        mainBannerUrl: files[0].tempFileURL || "",
        bannerImageUrls: [
          files[1].tempFileURL || "",
          files[2].tempFileURL || "",
          files[3].tempFileURL || ""
        ].filter(item => {
          return item
        })
      })
    } catch (err) {
      console.warn("首页云图片加载超时或失败，已使用兜底处理", err)

      wx.showToast({
        title: "图片加载失败，稍后再试",
        icon: "none"
      })
    } finally {
      this.setData({
        isLoadingImages: false
      })
    }
  },

  onNameInput(e) {
    this.setData({
      name: e.detail.value
    })
  },

  onRoomInput(e) {
    this.setData({
      room: e.detail.value
    })
  },

  onGameChange(e) {
    this.setData({
      selectedGame: this.data.games[e.detail.value]
    })
  },

  onProbabilityChange(e) {
    this.setData({
      selectedProbability: this.data.probabilities[e.detail.value]
    })
  },

  onTableChange(e) {
    this.setData({
      selectedTable: this.data.tableNames[e.detail.value]
    })
  },

  openGamePicker() {
    this.setData({
      selectorVisible: true,
      selectorTitle: "选择意向桌游",
      selectorType: "game",
      selectorOptions: this.data.games
    })
  },

  openProbabilityPicker() {
    this.setData({
      selectorVisible: true,
      selectorTitle: "选择参加可能性",
      selectorType: "probability",
      selectorOptions: this.data.probabilities
    })
  },

  openTablePicker() {
    this.setData({
      selectorVisible: true,
      selectorTitle: "选择桌位",
      selectorType: "table",
      selectorOptions: this.data.tablePickerNames
    })
  },

  closeSelector() {
    this.setData({
      selectorVisible: false,
      selectorTitle: "",
      selectorType: "",
      selectorOptions: []
    })
  },

  noop() {},

  selectOption(e) {
    const index = e.currentTarget.dataset.index

    if (this.data.selectorType === "game") {
      this.setData({
        selectedGame: this.data.games[index]
      })
    }

    if (this.data.selectorType === "probability") {
      this.setData({
        selectedProbability: this.data.probabilities[index]
      })
    }

    if (this.data.selectorType === "table") {
      this.setData({
        selectedTable: this.data.tableNames[index]
      })
    }

    this.closeSelector()
  },

  goGamesPage() {
    wx.navigateTo({
      url: "/pages/games/games"
    })
  },

  goRulesPage() {
    wx.navigateTo({
      url: "/pages/rules/rules"
    })
  },

  goSeatsPage() {
    wx.setStorageSync("seatPageData", {
      tables: this.data.tables,
      activityTitle: this.data.activityTitle,
      activityDate: this.data.activityDate,
      activityTime: this.data.activityTime,
      activityPlace: this.data.activityPlace,
      bookingCount: this.data.bookings.length
    })

    wx.navigateTo({
      url: "/pages/seats/seats"
    })
  },

  async loadBookings() {
    if (this.data.isRefreshing) {
      console.warn("预约数据正在刷新，本次重复刷新已跳过")
      return
    }

    this.initCloudDatabase()

    this.setData({
      isRefreshing: true
    })

    wx.showLoading({
      title: "加载中"
    })

    try {
      const res = await this.requestWithTimeout(
        bookingsDB
          .where({
            activityId: this.data.activityId
          })
          .limit(100)
          .get(),
        8000,
        "刷新预约数据"
      )

      const bookings = res.data.map(item => {
        return {
          id: item._id,
          _id: item._id,
          activityId: item.activityId,
          activityTitle: item.activityTitle,
          activityDate: item.activityDate,
          name: item.name,
          room: item.room,
          game: item.game,
          probability: item.probability,
          table: item.table,
          createTime: item.createTime,
          updateTime: item.updateTime
        }
      })

      this.setData({
        bookings: bookings
      }, () => {
        this.updateTables()
      })
    } catch (err) {
      console.warn("刷新预约数据超时或失败，已使用兜底处理", err)

      wx.showToast({
        title: "刷新失败，请稍后重试",
        icon: "none"
      })

      this.updateTables()
    } finally {
      wx.hideLoading()
      this.setData({
        isRefreshing: false
      })
    }
  },

  updateTables() {
    const tables = this.data.tableConfigs.map(config => {
      const members = this.data.bookings.filter(item => {
        return item.table === config.name
      })

      const gameCount = {}

      members.forEach(item => {
        const gameName = this.getShortGameName(item.game)

        if (gameCount[gameName]) {
          gameCount[gameName] = gameCount[gameName] + 1
        } else {
          gameCount[gameName] = 1
        }
      })

      const games = Object.keys(gameCount).map(gameName => {
        return gameName + " ×" + gameCount[gameName]
      })

      const seatDots = []
      const isLargeTable = config.capacity > 6

      for (let i = 0; i < config.capacity; i = i + 1) {
        seatDots.push({
          index: i,
          occupied: i < members.length,
          positionClass: (isLargeTable ? "person-large-" : "person-small-") + i
        })
      }

      const shortMembers = members.map(item => {
        return {
          id: item.id,
          name: item.name,
          game: this.getShortGameName(item.game)
        }
      })

      return {
        name: config.name,
        capacity: config.capacity,
        desc: config.desc,
        current: members.length,
        games: games,
        shortGames: games,
        members: members,
        shortMembers: shortMembers,
        seatDots: seatDots
      }
    })

    const tablePickerNames = tables.map(table => {
      if (table.current >= table.capacity) {
        return table.name + "（已满）"
      }

      return table.name + "（" + table.current + "/" + table.capacity + "）"
    })

    this.setData({
      tables: tables,
      tablePickerNames: tablePickerNames
    })
  },

  getShortGameName(game) {
    if (!game) {
      return ""
    }

    return game
      .split("（")[0]
      .replace("【大桌】", "")
      .replace("【小桌】", "")
  },

  showCloudError(actionName, err) {
    const message = err && err.errMsg ? err.errMsg : "没有返回具体错误信息"

    this.setData({
      submitStatus: actionName + "失败：" + message
    })

    wx.showModal({
      title: actionName + "失败",
      content: message,
      showCancel: false
    })
  },

  submitBooking() {
    if (this.data.isSubmitting) {
      console.warn("预约正在提交，本次重复点击已跳过")
      return
    }

    this.initCloudDatabase()

    this.setData({
      isSubmitting: true,
      submitStatus: "已点击报名按钮，正在检查填写内容..."
    })

    if (
      !this.data.name ||
      !this.data.room ||
      !this.data.selectedGame ||
      !this.data.selectedProbability ||
      !this.data.selectedTable
    ) {
      this.setData({
        isSubmitting: false,
        submitStatus: "提交失败：姓名、房号、桌游、参加可能性和桌位都要填写。"
      })

      wx.showToast({
        title: "请填完整信息",
        icon: "none"
      })
      return
    }

    const existingBooking = this.data.bookings.find(item => {
      return item.name === this.data.name && item.room === this.data.room
    })

    const selectedTableInfo = this.data.tables.find(item => {
      return item.name === this.data.selectedTable
    })

    const selectedTableMembersExceptMe = this.data.bookings.filter(item => {
      const isSamePerson = item.name === this.data.name && item.room === this.data.room

      return item.table === this.data.selectedTable && !isSamePerson
    })

    if (selectedTableInfo && selectedTableMembersExceptMe.length >= selectedTableInfo.capacity) {
      this.setData({
        isSubmitting: false,
        submitStatus: "提交失败：选择的桌位已经满了。"
      })

      wx.showToast({
        title: "这个桌位已经满了",
        icon: "none"
      })
      return
    }

    const bookingData = {
      activityId: this.data.activityId,
      activityTitle: this.data.activityTitle,
      activityDate: this.data.activityDate,
      name: this.data.name,
      room: this.data.room,
      game: this.data.selectedGame,
      probability: this.data.selectedProbability,
      table: this.data.selectedTable,
      updateTime: db.serverDate()
    }

    wx.showLoading({
      title: "提交中"
    })

    this.setData({
      submitStatus: "正在提交到云数据库 bookings..."
    })

    if (existingBooking) {
      bookingsDB
        .doc(existingBooking._id)
        .update({
          data: bookingData
        })
        .then(() => {
          wx.hideLoading()

          this.setData({
            isSubmitting: false,
            submitStatus: "预约已更新成功，正在刷新页面数据。"
          })

          wx.showToast({
            title: "已更新预约",
            icon: "success"
          })

          wx.showModal({
            title: "预约已更新",
            content: "预约已经写入云数据库 bookings。\n记录ID：" + existingBooking._id,
            showCancel: false
          })

          this.setData({
            name: "",
            room: "",
            selectedGame: "",
            selectedProbability: "",
            selectedTable: "",
            submitStatus: "预约已更新成功。"
          })

          this.loadBookings()
        })
        .catch(err => {
          wx.hideLoading()
          console.warn("更新预约超时或失败，已恢复提交状态", err)

          this.setData({
            isSubmitting: false
          })

          this.showCloudError("更新预约", err)
        })
        .finally(() => {
          wx.hideLoading()

          this.setData({
            isSubmitting: false
          })
        })
    } else {
      bookingsDB
        .add({
          data: {
            activityId: this.data.activityId,
            activityTitle: this.data.activityTitle,
            activityDate: this.data.activityDate,
            name: this.data.name,
            room: this.data.room,
            game: this.data.selectedGame,
            probability: this.data.selectedProbability,
            table: this.data.selectedTable,
            updateTime: db.serverDate(),
            createTime: db.serverDate()
          }
        })
        .then(addRes => {
          wx.hideLoading()

          this.setData({
            isSubmitting: false,
            submitStatus: "报名成功，正在用记录ID从云端确认：" + addRes._id
          })

          bookingsDB
            .doc(addRes._id)
            .get()
            .then(() => {
              this.setData({
                submitStatus: "报名成功，已从云端确认记录存在。记录ID：" + addRes._id
              })

              wx.showToast({
                title: "报名成功",
                icon: "success"
              })

              wx.showModal({
                title: "报名成功",
                content: "新预约已经写入并从云端读回。\n记录ID：" + addRes._id,
                showCancel: false
              })
            })
            .catch(confirmErr => {
              console.warn("报名成功后确认读取超时或失败，已使用兜底处理", confirmErr)

              this.setData({
                submitStatus: "报名接口返回成功，但按记录ID读回失败：" + addRes._id
              })

              this.showCloudError("确认读取", confirmErr)
            })

          this.setData({
            name: "",
            room: "",
            selectedGame: "",
            selectedProbability: "",
            selectedTable: "",
            submitStatus: "报名成功。云端记录ID：" + addRes._id
          })

          this.loadBookings()
        })
        .catch(err => {
          wx.hideLoading()
          console.warn("报名超时或失败，已恢复提交状态", err)

          this.setData({
            isSubmitting: false
          })

          this.showCloudError("报名", err)
        })
        .finally(() => {
          wx.hideLoading()

          this.setData({
            isSubmitting: false
          })
        })
    }
  },

  cancelMyBooking() {
    if (this.data.isSubmitting) {
      console.warn("正在处理上一项操作，本次取消预约已跳过")
      return
    }

    this.initCloudDatabase()

    if (!this.data.name || !this.data.room) {
      wx.showToast({
        title: "请先填写姓名和房号",
        icon: "none"
      })
      return
    }

    const existingBooking = this.data.bookings.find(item => {
      return item.name === this.data.name && item.room === this.data.room
    })

    if (!existingBooking) {
      wx.showToast({
        title: "没有找到你的预约",
        icon: "none"
      })
      return
    }

    wx.showModal({
      title: "确认取消预约？",
      content: "将取消当前姓名和房号对应的预约。",
      success: res => {
        if (res.confirm) {
          this.setData({
            isSubmitting: true
          })

          bookingsDB
            .doc(existingBooking._id)
            .remove()
            .then(() => {
              wx.showToast({
                title: "已取消预约",
                icon: "success"
              })

              this.setData({
                selectedGame: "",
                selectedProbability: "",
                selectedTable: ""
              })

              this.loadBookings()
            })
            .catch(err => {
              console.warn("取消预约超时或失败，已恢复页面状态", err)

              wx.showToast({
                title: "取消失败",
                icon: "none"
              })
            })
            .finally(() => {
              this.setData({
                isSubmitting: false
              })
            })
        }
      }
    })
  },

  cancelBooking(e) {
    this.initCloudDatabase()

    const id = e.currentTarget.dataset.id

    wx.showModal({
      title: "确认取消？",
      content: "管理员将删除这条预约。",
      success: res => {
        if (res.confirm) {
          bookingsDB
            .doc(id)
            .remove()
            .then(() => {
              wx.showToast({
                title: "已取消",
                icon: "success"
              })

              this.loadBookings()
            })
            .catch(err => {
              console.warn("管理员取消超时或失败，已使用兜底处理", err)

              wx.showToast({
                title: "取消失败",
                icon: "none"
              })
            })
        }
      }
    })
  },

  enterAdminMode() {
    wx.showModal({
      title: "进入管理员模式",
      editable: true,
      placeholderText: "请输入管理员密码",
      success: res => {
        if (res.confirm && res.content === this.data.adminPassword) {
          this.setData({
            isAdmin: true
          })

          wx.showToast({
            title: "已进入管理员模式",
            icon: "success"
          })
        } else if (res.confirm) {
          wx.showToast({
            title: "密码错误",
            icon: "none"
          })
        }
      }
    })
  },

  exitAdminMode() {
    this.setData({
      isAdmin: false
    })

    wx.showToast({
      title: "已退出管理员模式",
      icon: "success"
    })
  },

  copyBookingList() {
    if (this.data.bookings.length === 0) {
      wx.showToast({
        title: "当前没有预约",
        icon: "none"
      })
      return
    }

    let text = "【" + this.data.activityTitle + "预约名单】\n"
    text = text + "日期：" + this.data.activityDate + "\n"
    text = text + "时间：" + this.data.activityTime + "\n"
    text = text + "地点：" + this.data.activityPlace + "\n\n"

    this.data.tables.forEach(table => {
      text = text + table.name + " " + table.current + "/" + table.capacity + "\n"

      if (table.members.length === 0) {
        text = text + "暂无预约\n\n"
      } else {
        table.members.forEach((member, index) => {
          text = text + (index + 1) + ". " +
            member.name + "｜" +
            member.room + "｜" +
            member.game + "｜" +
            member.probability + "\n"
        })

        text = text + "\n"
      }
    })

    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({
          title: "名单已复制",
          icon: "success"
        })
      }
    })
  },

  onShareAppMessage() {
    return {
      title: this.data.activityTitle + "预约",
      path: "/pages/index/index"
    }
  },

  clearAllBookings() {
    this.initCloudDatabase()

    wx.showModal({
      title: "确认清空？",
      content: "这只会删除当前活动的预约数据，不会删除其他日期的数据。",
      success: res => {
        if (res.confirm) {
          bookingsDB
            .where({
              activityId: this.data.activityId
            })
            .limit(100)
            .get()
            .then(queryRes => {
              const removeTasks = queryRes.data.map(item => {
                return bookingsDB.doc(item._id).remove()
              })

              return Promise.all(removeTasks)
            })
            .then(() => {
              wx.showToast({
                title: "已清空",
                icon: "success"
              })

              this.loadBookings()
            })
            .catch(err => {
              console.warn("清空测试数据超时或失败，已使用兜底处理", err)

              wx.showToast({
                title: "清空失败",
                icon: "none"
              })
            })
        }
      }
    })
  }
})
