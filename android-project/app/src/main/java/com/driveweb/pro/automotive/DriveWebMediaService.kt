package com.driveweb.pro.automotive

import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession

/**
 * Approved Android Auto audio service using Jetpack Media3.
 * Supports steering-wheel controls, voice playback, and background audio while driving.
 */
class DriveWebMediaService : MediaLibraryService() {
    private var mediaLibrarySession: MediaLibrarySession? = null

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this).build()
        val sampleMeta = MediaMetadata.Builder()
            .setTitle("DriveWeb Audio Companion")
            .setArtist("DriveWeb Pro")
            .build()
        player.setMediaItem(
            MediaItem.Builder()
                .setMediaId("driveweb-welcome")
                .setMediaMetadata(sampleMeta)
                .build()
        )
        mediaLibrarySession = MediaLibrarySession.Builder(
            this,
            player,
            object : MediaLibrarySession.Callback {}
        ).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaLibrarySession? {
        return mediaLibrarySession
    }

    override fun onDestroy() {
        mediaLibrarySession?.run {
            player.release()
            release()
            mediaLibrarySession = null
        }
        super.onDestroy()
    }
}
