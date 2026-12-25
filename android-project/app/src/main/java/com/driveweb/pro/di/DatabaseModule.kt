package com.driveweb.pro.di

import android.content.Context
import androidx.room.Room
import com.driveweb.pro.data.database.DriveWebDatabase
import com.driveweb.pro.data.database.dao.BookmarkDao
import com.driveweb.pro.data.database.dao.DownloadDao
import com.driveweb.pro.data.database.dao.HistoryDao
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object DatabaseModule {

    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): DriveWebDatabase {
        return Room.databaseBuilder(
            context,
            DriveWebDatabase::class.java,
            "driveweb_pro.db"
        ).build()
    }

    @Provides
    fun provideBookmarkDao(database: DriveWebDatabase): BookmarkDao = database.bookmarkDao()

    @Provides
    fun provideHistoryDao(database: DriveWebDatabase): HistoryDao = database.historyDao()

    @Provides
    fun provideDownloadDao(database: DriveWebDatabase): DownloadDao = database.downloadDao()
}
