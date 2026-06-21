Page({
  data: {
    tables: [],
    activityTitle: "后乐寮周五桌游夜",
    activityDate: "",
    activityTime: "",
    activityPlace: "",
    bookingCount: 0
  },

  onLoad() {
    const seatPageData = wx.getStorageSync("seatPageData") || {}

    this.setData({
      tables: seatPageData.tables || [],
      activityTitle: seatPageData.activityTitle || "后乐寮周五桌游夜",
      activityDate: seatPageData.activityDate || "",
      activityTime: seatPageData.activityTime || "",
      activityPlace: seatPageData.activityPlace || "",
      bookingCount: seatPageData.bookingCount || 0
    })
  }
})
