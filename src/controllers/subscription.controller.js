import mongoose, { isValidObjectId } from "mongoose";
import { Subscribe } from "../models/subscription.model.js"
import { apiResponse } from "../utils/ApiResponse.js"

const toggleSubscription = async (req, res) => {
    const { channelId } = req.params

    if (channelId.toString() === req.user?._id.toString()) {
        return res.status(400).json({ message: "You cannot subscribe to your own channel." });
    }

    const isSubscribe = await Subscribe.findOne(
        {
            channel: channelId,
            subscriber: req.user?._id
        }
    )

    if (isSubscribe) {
        await Subscribe.findByIdAndDelete(isSubscribe._id)

        return res.
            status(200).
            json(new apiResponse(200, { isSubscribed: false }, "Channel unsubscribed successfully."))
    }
    
    await Subscribe.create(
        {
            channel: channelId,
            subscriber: req.user?._id
        }
    )

    return res.
        status(200).
        json(new apiResponse(200, { isSubscribed: true }, "Channel subscribed successfully."))

}

const getUserChannelSubscribers = async (req, res) => {
    const { channelId } = req.params

    if (!isValidObjectId(channelId)) {
        return res.status(400).json({ message: "Invalid channel id." })
    }

    const subscriberUser = await Subscribe.aggregate([
        {
            $match: { channel: new mongoose.Types.ObjectId(channelId) }
        },
        {
            $lookup: {
                from: "users",
                localField: "subscriber",
                foreignField: '_id',
                as: "subscriberDetails",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            fullname: 1,
                            avatar: 1
                        }
                    }
                ]

            }
        },
        {
            $unwind: "$subscriberDetails"
        },
        {
            $project: {
                _id: 0,
                subscriber: "$subscriberDetails"
            }
        }
    ])

    return res.status(200)
        .json(new apiResponse(200, subscriberUser, "Subscriber found successfully."))

}

const getSubscribedChannels = async (req, res) => {
    const { subscriberId } = req.params

    if (!isValidObjectId(subscriberId)) {
        return res.status(400).json({ message: "Invalid subscriber id." })
    }

    const channelUser = await Subscribe.aggregate([
        {
            $match: { subscriber: new mongoose.Types.ObjectId(subscriberId) }
        },
        {
            $lookup: {
                from: "users",
                localField: "channel",
                foreignField: '_id',
                as: "channelDetails",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            fullname: 1,
                            avatar: 1
                        }
                    }
                ]

            }
        },
        {
            $unwind: "$channelDetails"
        },
        {
            $project: {
                _id: 0,
                channel: "$channelDetails"
            }
        }
    ])

    return res.status(200)
        .json(new apiResponse(200, channelUser, "Subscriber found successfully."))
}

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}