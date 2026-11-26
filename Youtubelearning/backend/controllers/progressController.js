const Progress = require("../models/Progress");

async function updateProgress(req, res, next) {
  try {
    const {
      videoId,
      playlistId = null,
      watchedSeconds = 0,
      lastPositionSec = 0,
      maxPositionSec = 0,
      durationSec = 0,
      completionPercent = 0,
      isCompleted = false
    } = req.body;

    const now = new Date();

    // Build atomic update — avoids read-modify-write race condition.
    // $max ensures we only keep the highest value for time-based fields.
    // $inc atomically increments watch sessions.
    // $set handles positional fields and completion state.
    const update = {
      $max: {
        watchedSeconds,
        maxPositionSec,
        // Only grow durationSec if provided
        ...(durationSec > 0 && { durationSec }),
      },
      $set: {
        lastPositionSec,
        completionPercent,
        isCompleted: Boolean(isCompleted),
        lastWatchedAt: now,
        ...(playlistId && { playlist: playlistId }),
      },
      $inc: {
        watchSessions: 1,
      },
    };

    // Only set completedAt when first transitioning to completed state
    if (Boolean(isCompleted)) {
      update.$set.completedAt = now;
    }

    const progress = await Progress.findOneAndUpdate(
      { user: req.user._id, video: videoId },
      {
        ...update,
        // On new doc, also set firstWatchedAt (only once, not on every update)
        $setOnInsert: { firstWatchedAt: now },
      },
      { upsert: true, returnDocument: "after", runValidators: false }
    );

    return res.status(200).json({
      ok: true,
      message: "Progress updated successfully",
      progress
    });
  } catch (error) {
    next(error);
  }
}


async function listProgress(req, res, next) {
  try {
    const progressList = await Progress.find({ user: req.user._id })
      .populate("video")
      .populate("playlist")
      .sort({ lastWatchedAt: -1 });

    return res.status(200).json({
      ok: true,
      count: progressList.length,
      progress: progressList
    });
  } catch (error) {
    next(error);
  }
}

async function getVideoProgress(req, res, next) {
  try {
    const progress = await Progress.findOne({
      user: req.user._id,
      video: req.params.videoId
    })
      .populate("video")
      .populate("playlist");

    if (!progress) {
      return res.status(404).json({
        ok: false,
        error: "Progress not found"
      });
    }

    return res.status(200).json({
      ok: true,
      progress
    });
  } catch (error) {
    next(error);
  }
}

async function getContinueWatching(req, res, next) {
  try {
    const items = await Progress.find({
      user: req.user._id,
      isCompleted: false,
      lastPositionSec: { $gt: 0 }
    })
      .populate("video")
      .populate("playlist")
      .sort({ lastWatchedAt: -1 })
      .limit(12);

    return res.status(200).json({
      ok: true,
      count: items.length,
      items
    });
  } catch (error) {
    next(error);
  }
}

async function getRecentProgress(req, res, next) {
  try {
    const items = await Progress.find({
      user: req.user._id
    })
      .populate("video")
      .populate("playlist")
      .sort({ lastWatchedAt: -1 })
      .limit(20);

    return res.status(200).json({
      ok: true,
      count: items.length,
      items
    });
  } catch (error) {
    next(error);
  }
}

async function getProgressSummary(req, res, next) {
  try {
    const summary = await Progress.aggregate([
      {
        $match: {
          user: req.user._id
        }
      },
      {
        $group: {
          _id: null,
          totalTrackedVideos: { $sum: 1 },
          completedVideos: {
            $sum: {
              $cond: [{ $eq: ["$isCompleted", true] }, 1, 0]
            }
          },
          totalWatchTimeSec: { $sum: "$watchedSeconds" },
          averageCompletionPercent: { $avg: "$completionPercent" }
        }
      }
    ]);

    return res.status(200).json({
      ok: true,
      summary:
        summary[0] || {
          totalTrackedVideos: 0,
          completedVideos: 0,
          totalWatchTimeSec: 0,
          averageCompletionPercent: 0
        }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  updateProgress,
  listProgress,
  getVideoProgress,
  getContinueWatching,
  getRecentProgress,
  getProgressSummary
};