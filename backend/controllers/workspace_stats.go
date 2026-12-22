package controllers

import (
	"net/http"
	"time"

	"git.pcux.cn/xuans/Smail/consts"
	"git.pcux.cn/xuans/Smail/db"
	"git.pcux.cn/xuans/Smail/dto/response"
	"git.pcux.cn/xuans/Smail/models"
	"git.pcux.cn/xuans/Smail/services/list"
	appcontext "git.pcux.cn/xuans/Smail/utils/context"
	log "github.com/sirupsen/logrus"
)

// workspaceStatsWindow 是工作台实时卡片使用的统计窗口。
const workspaceStatsWindow = 24 * time.Hour

type workspaceStatsResponse struct {
	Storage  workspaceStorageStats  `json:"storage"`
	Traffic  workspaceTrafficStats  `json:"traffic"`
	Security workspaceSecurityStats `json:"security"`
}

type workspaceStorageStats struct {
	UsedBytes int64 `json:"usedBytes"`
	MailCount int64 `json:"mailCount"`
}

type workspaceTrafficStats struct {
	Received int64 `json:"received"`
	Sent     int64 `json:"sent"`
}

type workspaceSecurityStats struct {
	Blacklisted int64 `json:"blacklisted"`
	AuthFailed  int64 `json:"authFailed"`
}

// GetWorkspaceStats 返回当前账号的工作台只读概览。
// 所有统计都按当前账号过滤，只返回计数与体积，不读取邮件正文或其他账号数据。
func GetWorkspaceStats(ctx *appcontext.Context, w http.ResponseWriter, req *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if ctx == nil || ctx.UserID <= 0 {
		response.NewErrorResponse(response.NeedLogin, "请先登录", "").FPrint(w)
		return
	}
	if db.Instance == nil {
		response.NewErrorResponse(response.ServerError, "读取工作台统计失败", "").FPrint(w)
		return
	}
	result, err := loadWorkspaceStats(ctx)
	if err != nil {
		log.WithContext(ctx).WithError(err).Warn("读取工作台统计失败")
		response.NewErrorResponse(response.ServerError, "读取工作台统计失败", "").FPrint(w)
		return
	}
	response.NewSuccessResponse(result).FPrint(w)
}

func loadWorkspaceStats(ctx *appcontext.Context) (workspaceStatsResponse, error) {
	result := workspaceStatsResponse{}

	total, size, err := list.Stat(ctx)
	if err != nil {
		return result, err
	}
	result.Storage.MailCount = total
	result.Storage.UsedBytes = size

	since := time.Now().Add(-workspaceStatsWindow)
	if result.Traffic, err = loadTrafficStats(ctx.UserID, since); err != nil {
		return result, err
	}
	if result.Security, err = loadSecurityStats(ctx.UserID, since); err != nil {
		return result, err
	}
	return result, nil
}

// loadTrafficStats 统计窗口内的收信与发信数量，只做计数聚合。
func loadTrafficStats(userID int, since time.Time) (workspaceTrafficStats, error) {
	var stats workspaceTrafficStats
	countByType := func(emailType int8) (int64, error) {
		return db.Instance.Table("email").
			Join("LEFT", "user_email", "email.id = user_email.email_id").
			Where("user_email.user_id = ? AND user_email.status != ? AND email.type = ? AND email.send_date >= ?",
				userID, consts.EmailStatusDel, emailType, since).
			Count(new(models.Email))
	}
	var err error
	if stats.Received, err = countByType(consts.EmailTypeReceive); err != nil {
		return stats, err
	}
	if stats.Sent, err = countByType(consts.EmailTypeSend); err != nil {
		return stats, err
	}
	return stats, nil
}

// loadSecurityStats 统计窗口内认证未通过的收信数，以及当前账号的黑名单条目数。
func loadSecurityStats(userID int, since time.Time) (workspaceSecurityStats, error) {
	var stats workspaceSecurityStats
	var authFailed int64
	var err error
	authFailed, err = db.Instance.Table("email").
		Join("LEFT", "user_email", "email.id = user_email.email_id").
		Where("user_email.user_id = ? AND user_email.status != ? AND email.type = ? AND email.send_date >= ?",
			userID, consts.EmailStatusDel, consts.EmailTypeReceive, since).
		And("(email.spf_check = 0 OR email.dkim_check = 0)").
		Count(new(models.Email))
	if err != nil {
		return stats, err
	}
	stats.AuthFailed = authFailed

	var blacklisted int64
	blacklisted, err = db.Instance.Table(&models.UserTrustedSender{}).
		Where("user_id = ? AND filter_type = ?", userID, models.FilterTypeBlacklist).
		Count(new(models.UserTrustedSender))
	if err != nil {
		return stats, err
	}
	stats.Blacklisted = blacklisted
	return stats, nil
}
