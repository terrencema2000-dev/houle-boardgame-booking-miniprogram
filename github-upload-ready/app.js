App({
  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({
        env: "cloud1-d5gaejswt9956fafa",
        traceUser: true
      })
    }
  }
})