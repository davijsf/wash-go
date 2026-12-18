using WashGo.Application.DTOs.Bookings;
using WashGo.Domain.Enums;

namespace WashGo.Application.Interfaces;

public interface IBookingService
{
    Task<BookingResponse> CreateAsync(Guid clientId, CreateBookingRequest request);
    Task<List<BookingResponse>> GetClientBookingsAsync(Guid clientId);
    Task<List<BookingResponse>> GetCarWashBookingsAsync(Guid donoId, DateOnly? data = null);
    Task<BookingResponse> UpdateStatusAsync(Guid donoId, Guid bookingId, BookingStatusEnu status);
}
