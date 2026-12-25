package com.driveweb.pro.data.database.entities

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "bookmark_folders")
data class BookmarkFolderEntity(
    @PrimaryKey val id: String,
    val name: String,
    val createdAt: Long
)

@Entity(
    tableName = "bookmarks",
    indices = [Index(value = ["folderId"]), Index(value = ["url"], unique = true)]
)
data class BookmarkEntity(
    @PrimaryKey val id: String,
    val title: String,
    val url: String,
    val folderId: String,
    val createdAt: Long,
    val visitCount: Int = 0
)

@Entity(
    tableName = "history",
    indices = [Index(value = ["visitedAt"]), Index(value = ["url"])]
)
data class HistoryEntity(
    @PrimaryKey val id: String,
    val title: String,
    val url: String,
    val visitedAt: Long,
    val isSecure: Boolean,
    val trackersBlocked: Int
)

@Entity(tableName = "downloads", indices = [Index(value = ["createdAt"])])
data class DownloadEntity(
    @PrimaryKey val id: String,
    val filename: String,
    val url: String,
    val mimeType: String,
    val sizeBytes: Long,
    val downloadedBytes: Long,
    val status: String,
    val systemDownloadId: Long? = null,
    val createdAt: Long,
    val completedAt: Long? = null
)

@Entity(tableName = "saved_tabs")
data class SavedTabEntity(
    @PrimaryKey val id: String,
    val url: String,
    val title: String,
    val groupId: String?,
    val isActive: Boolean,
    val viewMode: String,
    val zoom: Int,
    val lastActiveAt: Long
)
