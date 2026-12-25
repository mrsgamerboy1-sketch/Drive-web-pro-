package com.driveweb.pro.data.database

import androidx.room.Database
import androidx.room.RoomDatabase
import com.driveweb.pro.data.database.dao.BookmarkDao
import com.driveweb.pro.data.database.dao.DownloadDao
import com.driveweb.pro.data.database.dao.HistoryDao
import com.driveweb.pro.data.database.entities.BookmarkEntity
import com.driveweb.pro.data.database.entities.BookmarkFolderEntity
import com.driveweb.pro.data.database.entities.DownloadEntity
import com.driveweb.pro.data.database.entities.HistoryEntity
import com.driveweb.pro.data.database.entities.SavedTabEntity

@Database(
    entities = [
        BookmarkFolderEntity::class,
        BookmarkEntity::class,
        HistoryEntity::class,
        DownloadEntity::class,
        SavedTabEntity::class,
    ],
    version = 1,
    exportSchema = false
)
abstract class DriveWebDatabase : RoomDatabase() {
    abstract fun bookmarkDao(): BookmarkDao
    abstract fun historyDao(): HistoryDao
    abstract fun downloadDao(): DownloadDao
}
