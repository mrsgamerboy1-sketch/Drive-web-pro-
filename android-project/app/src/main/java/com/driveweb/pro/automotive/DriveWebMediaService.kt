package com.driveweb.pro.automotive

import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.LibraryResult
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession
import androidx.media3.session.SessionError
import com.google.common.collect.ImmutableList
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture

/**
 * Approved Android Auto audio service using Jetpack Media3.
 * Uses a valid 2-level browsable tree (root -> browsable tabs -> items)
 * and never loads URI-less items into ExoPlayer so Android Auto never hangs.
 */
class DriveWebMediaService : MediaLibraryService() {
    private var mediaLibrarySession: MediaLibrarySession? = null

    private val rootItem: MediaItem by lazy {
        MediaItem.Builder()
            .setMediaId(ROOT_ID)
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle("DriveWeb Pro")
                    .setIsBrowsable(true)
                    .setIsPlayable(false)
                    .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_MIXED)
                    .build()
            )
            .build()
    }

    private val rootTabs: List<MediaItem> by lazy {
        listOf(
            MediaItem.Builder()
                .setMediaId(TAB_COMPANION)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("Companion")
                        .setSubtitle("Audio & safety status")
                        .setIsBrowsable(true)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_MIXED)
                        .build()
                )
                .build(),
            MediaItem.Builder()
                .setMediaId(TAB_READING)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("Reading List")
                        .setSubtitle("Saved on your phone")
                        .setIsBrowsable(true)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_PLAYLISTS)
                        .build()
                )
                .build()
        )
    }

    private val companionItems: List<MediaItem> by lazy {
        listOf(
            MediaItem.Builder()
                .setMediaId(ITEM_STATUS)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("DriveWeb Pro Connected")
                        .setArtist("Use phone or rear display for web & video")
                        .setIsBrowsable(false)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_MIXED)
                        .build()
                )
                .build()
        )
    }

    private val readingItems: List<MediaItem> by lazy {
        listOf(
            MediaItem.Builder()
                .setMediaId(ITEM_BOOKMARK_HINT)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("Saved Reading Queue")
                        .setArtist("Open DriveWeb Pro on phone while parked")
                        .setIsBrowsable(false)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_MIXED)
                        .build()
                )
                .build()
        )
    }

    private val allItems: List<MediaItem> by lazy {
        listOf(rootItem) + rootTabs + companionItems + readingItems
    }

    private val libraryCallback = object : MediaLibrarySession.Callback {
        override fun onGetLibraryRoot(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<MediaItem>> {
            return Futures.immediateFuture(LibraryResult.ofItem(rootItem, params))
        }

        override fun onGetChildren(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            parentId: String,
            page: Int,
            pageSize: Int,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> {
            val items = when (parentId) {
                ROOT_ID -> rootTabs
                TAB_COMPANION -> companionItems
                TAB_READING -> readingItems
                else -> emptyList()
            }
            return Futures.immediateFuture(
                LibraryResult.ofItemList(ImmutableList.copyOf(items), params)
            )
        }

        override fun onGetItem(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            mediaId: String
        ): ListenableFuture<LibraryResult<MediaItem>> {
            val item = allItems.firstOrNull { it.mediaId == mediaId }
            return if (item != null) {
                Futures.immediateFuture(LibraryResult.ofItem(item, null))
            } else {
                Futures.immediateFuture(LibraryResult.ofError(SessionError.ERROR_BAD_VALUE))
            }
        }

        override fun onAddMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>
        ): ListenableFuture<MutableList<MediaItem>> {
            // Only return items that have a valid playback URI so ExoPlayer never enters an error loop
            val playable = mediaItems.filter { it.localConfiguration?.uri != null }.toMutableList()
            return Futures.immediateFuture(playable)
        }
    }

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this).build()
        mediaLibrarySession = MediaLibrarySession.Builder(this, player, libraryCallback).build()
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

    companion object {
        private const val ROOT_ID = "driveweb-root"
        private const val TAB_COMPANION = "tab-companion"
        private const val TAB_READING = "tab-reading"
        private const val ITEM_STATUS = "item-status"
        private const val ITEM_BOOKMARK_HINT = "item-bookmark-hint"
    }
}
