
import { useEffect, useState } from "react";

import {
    getProductReviews,
    getRatingDistribution,
    getMyProductReview,
    deleteReview
} from "../services/reviewService";

import { supabase } from "../services/authService";

import { useAuth } from "../context/AuthContext";

import ReviewModal from "./ReviewModal";

import "./ReviewsSection.css";

function ReviewsSection({ productId, initialWrite = false }) {

    const { user } = useAuth();

    const [reviews, setReviews] = useState([]);
    const [distribution, setDistribution] = useState({});
    const [myReview, setMyReview] = useState(null);

    const [product, setProduct] = useState(null);

    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    const [showReviewModal, setShowReviewModal] = useState(initialWrite);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const pageSize = 5;
    const totalPages = Math.ceil(total / pageSize);


    // Load product information for ReviewModal
    const fetchProduct = async () => {

        try {

            const { data, error } = await supabase
                .from("products")
                .select("*")
                .eq("id", productId)
                .single();

            if (error) throw error;

            setProduct(data);

        } catch (err) {

            setError(err.message);

        }
    };


    // Load reviews
    const fetchReviews = async () => {

        try {

            setLoading(true);
            setError("");

            const [reviewData, ratingData, ownReview] =
                await Promise.all([
                    getProductReviews(productId, page, pageSize),
                    getRatingDistribution(productId),
                    getMyProductReview(productId)
                ]);

            setReviews(reviewData.reviews);
            setTotal(reviewData.total);
            setDistribution(ratingData);
            setMyReview(ownReview);

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {

        fetchReviews();

    }, [productId, page, user?.id]);


    // Load product information
    useEffect(() => {

        fetchProduct();

    }, [productId]);


    // Calculate average rating from distribution
    const averageRating = total
        ? (
            Object.entries(distribution).reduce(
                (sum, [star, value]) =>
                    sum + Number(star) * value.count,
                0
            ) / total
        ).toFixed(1)
        : "0.0";


    // Open review modal
    const openReviewModal = () => {

        setError("");
        setShowReviewModal(true);

    };


    // Delete review
    const handleDelete = async (reviewId) => {

        const confirmed = window.confirm(
            "Are you sure you want to delete your review?"
        );

        if (!confirmed) return;

        try {

            await deleteReview(reviewId);

            setSuccess("Review deleted successfully.");

            await fetchReviews();

        } catch (err) {

            setError(err.message);

        }
    };


    if (loading) {
        return <p>Loading customer reviews...</p>;
    }


    return (

        <div className="reviews-section">

            <h2>Customer Reviews</h2>

            {error && (
                <p className="review-error">{error}</p>
            )}

            {success && (
                <p className="review-success">{success}</p>
            )}


            {/* RATING SUMMARY */}

            <div className="reviews-overview">

                <div className="rating-overview">

                    <h1>{averageRating}</h1>

                    <div className="rating-stars">
                        {"★".repeat(Math.round(Number(averageRating)))}
                        {"☆".repeat(5 - Math.round(Number(averageRating)))}
                    </div>

                    <p>Based on {total} reviews</p>

                </div>


                <div className="rating-distribution">

                    {[5, 4, 3, 2, 1].map((star) => {

                        const item = distribution[star] || {
                            count: 0,
                            percentage: 0
                        };

                        return (

                            <div
                                className="rating-row"
                                key={star}
                            >

                                <span>{star} ★</span>

                                <div className="rating-bar">
                                    <div
                                        className="rating-bar-fill"
                                        style={{
                                            width: `${item.percentage}%`
                                        }}
                                    />
                                </div>

                                <span>{item.percentage}%</span>

                            </div>

                        );

                    })}

                </div>

            </div>


            <div className="review-actions">

                <h3>Customer Feedback</h3>

                {user && !myReview && (
                    <button onClick={openReviewModal}>
                        Write a Review
                    </button>
                )}

            </div>


            {/* ALL CUSTOMER REVIEWS */}

            <div className="customer-reviews-list">

                {reviews.length > 0 ? (

                    reviews.map((review) => {

                        const isOwner = user?.id === review.user_id;

                        return (

                            <div
                                className="customer-review"
                                key={review.id}
                            >

                                <div className="review-user">

                                    <div className="review-avatar">
                                        {review.display_name
                                            ?.charAt(0)
                                            .toUpperCase()}
                                    </div>

                                    <div>

                                        <strong>
                                            {review.display_name}
                                        </strong>

                                        <p>
                                            {new Date(
                                                review.created_at
                                            ).toLocaleDateString()}
                                        </p>

                                    </div>

                                </div>


                                <div className="review-stars">
                                    {"★".repeat(review.rating)}
                                    {"☆".repeat(5 - review.rating)}
                                </div>


                                <p className="review-comment">
                                    {review.comment}
                                </p>


                                {isOwner && (

                                    <div className="review-owner-actions">

                                        <button
                                            onClick={openReviewModal}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => handleDelete(review.id)}
                                        >
                                            Delete
                                        </button>

                                    </div>

                                )}

                            </div>

                        );

                    })

                ) : (

                    <div className="no-reviews">
                        <h3>No reviews yet</h3>
                        <p>Be the first customer to review this product!</p>
                    </div>

                )}

            </div>


            {/* PAGINATION */}

            {totalPages > 1 && (

                <div className="review-pagination">

                    <button
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Previous
                    </button>

                    <span>
                        Page {page} of {totalPages}
                    </span>

                    <button
                        disabled={page === totalPages}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                    </button>

                </div>

            )}


            {/* REVIEW MODAL */}

            {showReviewModal && product && (

                <ReviewModal
                    product={product}
                    onClose={() => setShowReviewModal(false)}
                    onSuccess={async () => {

                        setPage(1);

                        await fetchReviews();

                        setSuccess(
                            myReview
                                ? "Your review has been updated successfully!"
                                : "Your review has been submitted successfully!"
                        );

                    }}
                />

            )}

        </div>

    );

}

export default ReviewsSection;
