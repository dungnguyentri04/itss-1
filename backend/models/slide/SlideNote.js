import { DataTypes } from 'sequelize';
import sequelize from '../../config/db.js';

const SlideNote = sequelize.define('SlideNote', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        field: 'slide_note_id'
    },
    slideId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'slide_id'
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'user_id'
    },
    page: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'slide_note_page',
        validate: {
            min: 1
        }
    },
    content: {
        type: DataTypes.TEXT,
        field: 'slide_note_content'
    },
    posX: {
        type: DataTypes.DECIMAL(10, 6),
        allowNull: false,
        field: 'slide_note_pos_x',
        validate: {
            min: 0.0,
            max: 1.0
        }
    },
    posY: {
        type: DataTypes.DECIMAL(10, 6),
        allowNull: false,
        field: 'slide_note_pos_y',
        validate: {
            min: 0.0,
            max: 1.0
        }
    },
    createdAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'slide_note_created_at'
    },
    updatedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'slide_note_updated_at'
    }
}, {
    tableName: 'Slide_Note',
    timestamps: true,
    createdAt: 'slide_note_created_at',
    updatedAt: 'slide_note_updated_at',
    freezeTableName: true
    // Note: No unique constraint - allows multiple memos per page per user
});

export default SlideNote;